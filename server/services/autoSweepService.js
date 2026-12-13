const { JdpayGateway } = require('./jdpayGateway');

const INSTANT_METHODS = ['gcash_instant', 'maya_instant', 'gotyme_instant'];

function computeDepositBreakdown(pkg, referralBonuses = [], fallbackRatePhp = 58) {
  const principalUsd = Number(pkg.amountUsd || 0);
  const ratePhp = Number(pkg.lockedRatePhp || fallbackRatePhp || 58);

  const paymentFeeUsd = Number((principalUsd * 0.02).toFixed(2));
  const afterPaymentFeeUsd = Number((principalUsd - paymentFeeUsd).toFixed(2));

  const refs = (referralBonuses || [])
    .filter((b) => b.userPackageUid === pkg.uid || b.sourcePackageUid === pkg.uid || b.packageUid === pkg.uid)
    .sort((a, b) => Number(a.level || 0) - Number(b.level || 0))
    .map((b) => ({
      level: Number(b.level || 1),
      beneficiaryUsername: b.beneficiaryUsername || '',
      bonusUsd: Number(b.bonusUsd || 0),
      bonusPhp: Number((Number(b.bonusUsd || 0) * ratePhp).toFixed(2)),
    }));

  const referralUsd = Number(refs.reduce((s, r) => s + r.bonusUsd, 0).toFixed(2));
  const grossAfterRefUsd = Number(Math.max(0, afterPaymentFeeUsd - referralUsd).toFixed(2));
  const devFeeUsd = Number((grossAfterRefUsd * 0.05).toFixed(2));
  const netSweepUsd = Number(Math.max(0, grossAfterRefUsd - devFeeUsd).toFixed(2));
  const netSweepPhp = Number((netSweepUsd * ratePhp).toFixed(2));

  return {
    uid: pkg.uid,
    username: pkg.username,
    packageName: pkg.packageName,
    paymentMethod: pkg.paymentMethod,
    createdAt: pkg.activatedAt || pkg.createdAt,
    ratePhp,
    principalUsd,
    paymentFeeUsd,
    referralUsd,
    referralBreakdown: refs,
    grossAfterRefUsd,
    devFeeUsd,
    netSweepUsd,
    netSweepPhp,
    sweepStatus: pkg.ttpayAutoSweep?.status || 'pending',
    sweepBatchId: pkg.ttpayAutoSweep?.batchId || null,
    sweptAt: pkg.ttpayAutoSweep?.sweptAt || null,
  };
}

function getManilaDateStr(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function filterByDateRange(items, { range = 'today', start = '', end = '' } = {}) {
  const now = new Date();
  const todayStr = getManilaDateStr(now);

  return items.filter((item) => {
    const dStr = getManilaDateStr(new Date(item.createdAt || Date.now()));
    if (range === 'today') return dStr === todayStr;
    if (range === '7d') {
      const cutoff = getManilaDateStr(new Date(now.getTime() - 6 * 86400000));
      return dStr >= cutoff && dStr <= todayStr;
    }
    if (range === '30d') {
      const cutoff = getManilaDateStr(new Date(now.getTime() - 29 * 86400000));
      return dStr >= cutoff && dStr <= todayStr;
    }
    if (range === 'custom') {
      if (start && dStr < start) return false;
      if (end && dStr > end) return false;
      return true;
    }
    return true;
  });
}

async function run24HourAutoSweepBatch(devStore, saveDevStore, packageUids = null) {
  const cfg = devStore.settings?.ttpaySweep || {};
  if (!cfg.accountName || !cfg.accountNumber) {
    return { ok: false, message: 'Auto-Sweep Receiving Account is not configured yet.' };
  }

  const uidSet = Array.isArray(packageUids) && packageUids.length > 0 ? new Set(packageUids) : null;

  const pendingPkgs = (devStore.userPackages || []).filter(
    (p) =>
      INSTANT_METHODS.includes(p.paymentMethod) &&
      (p.status === 'active' || p.status === 'completed') &&
      !['completed', 'dispatched', 'sent'].includes(p.ttpayAutoSweep?.status) &&
      (!uidSet || uidSet.has(p.uid))
  );

  if (pendingPkgs.length === 0) {
    return { ok: true, count: 0, message: 'No pending Instant deposits to sweep in this cycle.' };
  }

  const fallbackRate = Number(devStore.settings?.phpRate || 58);
  const breakdowns = pendingPkgs.map((p) =>
    computeDepositBreakdown(p, devStore.referralBonuses || [], fallbackRate)
  );

  const totalNetSweepPhp = Number(
    breakdowns.reduce((s, b) => s + b.netSweepPhp, 0).toFixed(2)
  );
  // Single ₱5.00 withdrawal fee per 24-hour cycle
  const payoutPhp = Number(Math.max(0, totalNetSweepPhp - 5).toFixed(2));
  if (payoutPhp < 1) {
    return { ok: false, message: `Cycle net sweep (₱${totalNetSweepPhp.toFixed(2)}) is below ₱6.00 minimum.` };
  }

  const batchId = `SWEEP-${getManilaDateStr()}-${Date.now().toString(36).toUpperCase()}`;
  const gateway = new JdpayGateway();
  const resp = await gateway.createPayout({
    total_amount: String(payoutPhp),
    out_trade_no: batchId,
    bank_code: cfg.channel || 'gcash',
    account_name: cfg.accountName,
    account_number: cfg.accountNumber,
  });

  if (!resp || resp.code !== 0) {
    return { ok: false, message: resp?.message || 'JDPay declined the 24-hour Auto-Sweep batch.' };
  }

  const nowIso = new Date().toISOString();
  for (const p of pendingPkgs) {
    const bd = breakdowns.find((b) => b.uid === p.uid);
    p.ttpayAutoSweep = {
      status: 'completed',
      batchId,
      channel: cfg.channel || 'gcash',
      accountName: cfg.accountName,
      accountNumber: cfg.accountNumber,
      sweepAmountPhp: bd?.netSweepPhp || 0,
      referralReservePhp: Number(((bd?.referralUsd || 0) * (bd?.ratePhp || fallbackRate)).toFixed(2)),
      sweptAt: nowIso,
    };
  }
  await saveDevStore(devStore);
  return { ok: true, batchId, count: pendingPkgs.length, payoutPhp };
}

let lastAutoSweepDate = '';
function startAutoSweepScheduler(getStoreAndSave) {
  setInterval(async () => {
    try {
      const now = new Date();
      const manilaTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Manila',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      const todayStr = getManilaDateStr(now);
      if (manilaTime === '23:55' && lastAutoSweepDate !== todayStr) {
        lastAutoSweepDate = todayStr;
        const { devStore, saveDevStore, syncFromMySql } = getStoreAndSave();
        await syncFromMySql();
        await run24HourAutoSweepBatch(devStore, saveDevStore);
      }
    } catch (err) {
      console.error('[autoSweepScheduler] error:', err.message);
    }
  }, 30 * 1000);
}

module.exports = {
  INSTANT_METHODS,
  computeDepositBreakdown,
  filterByDateRange,
  run24HourAutoSweepBatch,
  startAutoSweepScheduler,
};
