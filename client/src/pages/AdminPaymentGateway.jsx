import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Printer, RefreshCw, Zap } from 'lucide-react';

export default function AdminPaymentGateway() {
  const [sweepCfg, setSweepCfg] = useState({
    enabled: false,
    channel: 'gcash',
    accountName: '',
    accountNumber: '',
    gcashInstantDepositEnabled: true,
    ttpayInstantWithdrawalEnabled: true,
  });
  const [rangeTab, setRangeTab] = useState('today'); // 'today' | '7d' | '30d' | 'custom'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [reportItems, setReportItems] = useState([]);
  const [reportTotals, setReportTotals] = useState({
    count: 0,
    principalUsd: 0,
    paymentFeeUsd: 0,
    referralUsd: 0,
    devFeeUsd: 0,
    netSweepUsd: 0,
    netSweepPhp: 0,
  });
  const [liveFunds, setLiveFunds] = useState({
    currentUsd: 0,
    currentPhp: 0,
    totalInUsd: 0,
    totalInPhp: 0,
    totalOutUsd: 0,
    totalOutPhp: 0,
  });
  const [savingSweep, setSavingSweep] = useState(false);
  const [runningBatch, setRunningBatch] = useState(false);
  const [selectedUids, setSelectedUids] = useState([]);
  const [jdpayWithdrawals, setJdpayWithdrawals] = useState([]);
  const [retryingWdId, setRetryingWdId] = useState('');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadGatewayData = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ range: rangeTab });
      if (rangeTab === 'custom') {
        if (customStart) qs.set('start', customStart);
        if (customEnd) qs.set('end', customEnd);
      }
      const [cfgRes, repRes, wdRes] = await Promise.all([
        fetch('/api/packages/admin/ttpay-sweep-config').then((r) => r.json()).catch(() => ({})),
        fetch(`/api/packages/admin/autosweep-report?${qs.toString()}`).then((r) => r.json()).catch(() => ({})),
        fetch('/api/packages/admin/withdrawals?status=all').then((r) => r.json()).catch(() => ({})),
      ]);
      if (cfgRes?.config && typeof cfgRes.config === 'object') {
        setSweepCfg((prev) => ({ ...prev, ...cfgRes.config }));
      }
      if (Array.isArray(repRes?.items)) {
        setReportItems(repRes.items);
        const sweepable = repRes.items
          .filter((item) => !['completed', 'dispatched', 'sent'].includes(item.sweepStatus))
          .map((item) => item.uid);
        setSelectedUids(sweepable);
      }
      if (repRes?.totals) {
        setReportTotals(repRes.totals);
      }
      if (repRes?.liveFunds) {
        setLiveFunds(repRes.liveFunds);
      }
      if (Array.isArray(wdRes?.items)) {
        setJdpayWithdrawals(
          wdRes.items.filter(
            (w) => w.ttpayDisbursement || w.lastDisbursementError || w.disbursementMode === 'ttpay'
          )
        );
      }
    } catch {
      // ignore
    }
  }, [rangeTab, customStart, customEnd]);

  useEffect(() => {
    loadGatewayData();
  }, [loadGatewayData]);

  const handleToggleInstantFeature = async (field, nextVal) => {
    setError('');
    setSweepCfg((prev) => ({ ...prev, [field]: nextVal }));
    try {
      const res = await fetch('/api/packages/admin/ttpay-sweep-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSweepCfg((prev) => ({ ...prev, [field]: !nextVal }));
        setError(data.message || 'Unable to update feature switch.');
        return;
      }
      if (data.config) setSweepCfg((prev) => ({ ...prev, ...data.config }));
      const label =
        field === 'gcashInstantDepositEnabled'
          ? 'Instant Deposit Gateway'
          : 'Instant Withdrawal Disbursement';
      showToast(`${label} ${nextVal ? 'Enabled' : 'Disabled'}.`);
    } catch {
      setSweepCfg((prev) => ({ ...prev, [field]: !nextVal }));
      setError('Network error updating feature switch.');
    }
  };

  const handleSaveSweep = async (e) => {
    e.preventDefault();
    setError('');
    setSavingSweep(true);
    try {
      const res = await fetch('/api/packages/admin/ttpay-sweep-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: true,
          channel: sweepCfg.channel,
          accountName: sweepCfg.accountName,
          accountNumber: sweepCfg.accountNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to save Auto-Sweep account.');
        return;
      }
      if (data.config) setSweepCfg((prev) => ({ ...prev, ...data.config }));
      showToast('JDPay Auto-Sweep receiving account saved.');
    } catch {
      setError('Network error saving Auto-Sweep account.');
    } finally {
      setSavingSweep(false);
    }
  };

  const sweepableUids = reportItems
    .filter((item) => !['completed', 'dispatched', 'sent'].includes(item.sweepStatus))
    .map((item) => item.uid);

  const handleToggleSelectAll = () => {
    if (selectedUids.length === sweepableUids.length) {
      setSelectedUids([]);
    } else {
      setSelectedUids(sweepableUids);
    }
  };

  const handleToggleSelectOne = (uid) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleRunCycleNow = async (overrideUids = null) => {
    const targetUids = Array.isArray(overrideUids) ? overrideUids : selectedUids;
    if (targetUids.length === 0) {
      setError('Please select at least one sweepable deposit.');
      return;
    }
    setError('');
    setRunningBatch(true);
    try {
      const res = await fetch('/api/packages/admin/autosweep-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageUids: targetUids }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to run 24-hour Auto-Sweep cycle.');
        return;
      }
      showToast(
        data.count > 0
          ? `Swept ${data.count} deposits (₱${Number(data.payoutPhp || 0).toFixed(2)}) • Batch ${data.batchId}`
          : data.message || 'No pending deposits to sweep.'
      );
      await loadGatewayData();
    } catch {
      setError('Network error running Auto-Sweep cycle.');
    } finally {
      setRunningBatch(false);
    }
  };

  const handleRetryJdpayWithdrawal = async (id) => {
    setError('');
    setRetryingWdId(id);
    try {
      const res = await fetch(`/api/packages/admin/withdrawals/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disbursementMode: 'ttpay' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Retry failed.');
      } else {
        showToast(data.message || 'JDPay withdrawal retried successfully.');
      }
      await loadGatewayData();
    } catch {
      setError('Network error retrying JDPay withdrawal.');
    } finally {
      setRetryingWdId('');
    }
  };

  const handlePrintReport = () => {
    const win = window.open('', '_blank', 'width=980,height=720');
    if (!win) return;
    const rangeLabel =
      rangeTab === 'today'
        ? 'Today'
        : rangeTab === '7d'
          ? 'Last 7 Days'
          : rangeTab === '30d'
            ? 'Last 1 Month'
            : `Custom (${customStart || 'Start'} to ${customEnd || 'End'})`;
    const rowsHtml = reportItems
      .map(
        (item) => `
        <tr>
          <td>${item.uid}<br/><small>@${item.username} • ${item.packageName}</small></td>
          <td>$${item.principalUsd.toFixed(2)}</td>
          <td>-$${item.paymentFeeUsd.toFixed(2)}</td>
          <td>-$${item.referralUsd.toFixed(2)}<br/><small>${(item.referralBreakdown || []).map((r) => `L${r.level} @${r.beneficiaryUsername}: $${r.bonusUsd.toFixed(2)}`).join(', ') || 'None'}</small></td>
          <td>-$${item.devFeeUsd.toFixed(2)}</td>
          <td><strong>$${item.netSweepUsd.toFixed(2)}</strong><br/><small>₱${item.netSweepPhp.toFixed(2)}</small></td>
          <td>${item.sweepStatus}</td>
        </tr>`
      )
      .join('');
    win.document.write(`
      <html>
        <head>
          <title>SafiraFX — JDPay Auto-Sweep Report (${rangeLabel})</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
            h1 { margin: 0 0 4px; font-size: 20px; }
            p { margin: 0 0 16px; color: #555; font-size: 13px; }
            .kpis { display: flex; gap: 16px; margin-bottom: 18px; flex-wrap: wrap; }
            .kpi { border: 1px solid #ddd; border-radius: 8px; padding: 10px 14px; min-width: 130px; }
            .kpi small { display: block; color: #666; font-size: 11px; text-transform: uppercase; }
            .kpi strong { font-size: 16px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; vertical-align: top; }
            th { background: #f4f4f4; }
          </style>
        </head>
        <body>
          <h1>SafiraFX — JDPay Auto-Sweep Cycle Report</h1>
          <p>Period: ${rangeLabel} • Generated: ${new Date().toLocaleString()} • 24h Cycle Schedule: 11:55 PM Manila Time</p>
          <div class="kpis">
            <div class="kpi"><small>Instant Deposits (${reportTotals.count})</small><strong>$${reportTotals.principalUsd.toFixed(2)}</strong></div>
            <div class="kpi"><small>2% Payment Fee</small><strong>$${reportTotals.paymentFeeUsd.toFixed(2)}</strong></div>
            <div class="kpi"><small>Referrals Left</small><strong>$${reportTotals.referralUsd.toFixed(2)}</strong></div>
            <div class="kpi"><small>5% Developer Fee</small><strong>$${reportTotals.devFeeUsd.toFixed(2)}</strong></div>
            <div class="kpi"><small>Net Sweepable</small><strong>$${reportTotals.netSweepUsd.toFixed(2)} (₱${reportTotals.netSweepPhp.toFixed(2)})</strong></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Order / Member</th>
                <th>Principal</th>
                <th>2% Fee</th>
                <th>Referrals Left</th>
                <th>5% Dev Fee</th>
                <th>Net Sweep</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="7">No records in this period.</td></tr>'}</tbody>
          </table>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="vx-ov-page" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {toast && (
        <div className="vx-alert is-info" role="status">
          <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="vx-alert is-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* JDPay Live Current Funds (Tracked In/Out) */}
      <section
        className="vx-glass-card"
        style={{
          padding: 20,
          background: 'linear-gradient(135deg, rgba(212, 175, 55,0.08), rgba(192, 198, 208,0.75))',
          border: '1px solid rgba(212, 175, 55,0.28)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#d4af37' }}>
              JDPay Live Current Funds (Tracked In / Out)
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#fff', marginTop: 4 }}>
              ${liveFunds.currentUsd.toFixed(2)}{' '}
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#d4af37' }}>
                (₱{liveFunds.currentPhp.toFixed(2)})
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)', marginTop: 4 }}>
              Excludes 2% payment fee and 5% developer fee (auto-received by dev).
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--vx-border)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>Total In (Net + Referrals)</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#c0c6d0' }}>
                +${liveFunds.totalInUsd.toFixed(2)} <small style={{ fontSize: '0.7rem' }}>(₱{liveFunds.totalInPhp.toFixed(2)})</small>
              </div>
            </div>
            <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--vx-border)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>Total Out (Sweeps + Withdrawals)</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#d4af37' }}>
                -${liveFunds.totalOutUsd.toFixed(2)} <small style={{ fontSize: '0.7rem' }}>(₱{liveFunds.totalOutPhp.toFixed(2)})</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Payment Gateway Enable / Disable Controls */}
      <section className="vx-glass-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Zap size={18} style={{ color: 'var(--vx-lime)' }} />
            <div>
              <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                Payment Gateway (JDPay Instant Deposit &amp; Real-Time Withdrawal)
              </h3>
              <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: 'var(--vx-text-muted)' }}>
                24-hour Auto-Sweep runs daily at 11:55 PM Manila time (single ₱5.00 withdrawal fee per cycle).
              </p>
            </div>
          </div>
          <button type="button" className="vx-icon-action" onClick={loadGatewayData} title="Refresh">
            <RefreshCw size={15} />
          </button>
        </div>

        <div className="vx-grid-2" style={{ gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>Instant Deposit Gateway</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)' }}>
                Show Instant payment tabs (GCash, Maya, GoTyme) in Member Packages
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleInstantFeature('gcashInstantDepositEnabled', !sweepCfg.gcashInstantDepositEnabled)}
              className={sweepCfg.gcashInstantDepositEnabled ? 'vx-btn-primary' : 'vx-btn-ghost'}
              style={{ width: 'auto', minWidth: 96, height: 34, fontSize: '0.78rem' }}
            >
              {sweepCfg.gcashInstantDepositEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>Instant Withdrawal Disbursement</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)' }}>
                Auto-disburse in real time when Admin approves payout
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleInstantFeature('ttpayInstantWithdrawalEnabled', !sweepCfg.ttpayInstantWithdrawalEnabled)}
              className={sweepCfg.ttpayInstantWithdrawalEnabled ? 'vx-btn-primary' : 'vx-btn-ghost'}
              style={{ width: 'auto', minWidth: 96, height: 34, fontSize: '0.78rem' }}
            >
              {sweepCfg.ttpayInstantWithdrawalEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>
      </section>

      {/* JDPay Auto-Sweep Receiving Account */}
      <section className="vx-glass-card" style={{ padding: 20 }}>
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
            JDPay Auto-Sweep Receiving Account
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--vx-text-muted)' }}>
            Net sweepable funds from each 24-hour cycle are sent here (leaving 2% payment fee, verified referrals, and 5% developer fee in JDPay).
          </p>
        </div>

        <form onSubmit={handleSaveSweep} className="vx-grid-2" style={{ gap: 12, alignItems: 'end' }}>
          <div className="vx-field" style={{ marginBottom: 0 }}>
            <label className="vx-label" htmlFor="sweepChan">Destination Channel</label>
            <select
              id="sweepChan"
              className="vx-input no-icon"
              value={sweepCfg.channel || 'gcash'}
              onChange={(e) => setSweepCfg((p) => ({ ...p, channel: e.target.value }))}
            >
              <option value="gcash">GCash</option>
              <option value="gotyme">GoTyme Bank</option>
              <option value="maya">Maya</option>
            </select>
          </div>
          <div className="vx-field" style={{ marginBottom: 0 }}>
            <label className="vx-label" htmlFor="sweepName">Account Holder Name</label>
            <input
              id="sweepName"
              type="text"
              className="vx-input no-icon"
              placeholder="e.g. SafiraFX / Juan Dela Cruz"
              value={sweepCfg.accountName || ''}
              onChange={(e) => setSweepCfg((p) => ({ ...p, accountName: e.target.value }))}
            />
          </div>
          <div className="vx-field" style={{ marginBottom: 0 }}>
            <label className="vx-label" htmlFor="sweepNum">Account / Mobile Number</label>
            <input
              id="sweepNum"
              type="text"
              className="vx-input no-icon"
              placeholder="09171234567"
              value={sweepCfg.accountNumber || ''}
              onChange={(e) => setSweepCfg((p) => ({ ...p, accountNumber: e.target.value }))}
            />
          </div>
          <button type="submit" className="vx-btn-primary" disabled={savingSweep} style={{ height: 42 }}>
            {savingSweep ? 'Saving...' : 'Save Auto-Sweep Account'}
          </button>
        </form>
      </section>

      {/* Auto-Sweep Cycle Report & Table */}
      <section className="vx-glass-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
              24-Hour Auto-Sweep &amp; Referral Reserve Report
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--vx-text-muted)' }}>
              Breakdown per Instant deposit: Principal − 2% Payment Fee − Actual Referrals − 5% Developer Fee = Net Sweep.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="vx-btn-ghost"
              onClick={handlePrintReport}
              style={{ width: 'auto', padding: '0 14px', height: 34, fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Printer size={14} /> Print Report
            </button>
            <button
              type="button"
              className="vx-btn-primary"
              disabled={runningBatch || selectedUids.length === 0}
              onClick={() => handleRunCycleNow()}
              style={{ width: 'auto', padding: '0 14px', height: 34, fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Zap size={14} />
              {runningBatch
                ? 'Sweeping...'
                : `Auto-Sweep Anytime (${selectedUids.length} Selected)`}
            </button>
          </div>
        </div>

        {/* Date Filter Tabs */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: 'Last 7 Days' },
            { id: '30d', label: 'Last 1 Month' },
            { id: 'custom', label: 'Custom Date Range' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRangeTab(t.id)}
              className={rangeTab === t.id ? 'vx-btn-primary' : 'vx-btn-ghost'}
              style={{ width: 'auto', padding: '0 14px', height: 32, fontSize: '0.76rem' }}
            >
              {t.label}
            </button>
          ))}
          {rangeTab === 'custom' && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="date"
                className="vx-input no-icon"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                style={{ width: 'auto', height: 32, fontSize: '0.76rem' }}
              />
              <span style={{ fontSize: '0.76rem', color: 'var(--vx-text-muted)' }}>to</span>
              <input
                type="date"
                className="vx-input no-icon"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                style={{ width: 'auto', height: 32, fontSize: '0.76rem' }}
              />
            </div>
          )}
        </div>

        {/* Summary KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>Instant Deposits ({reportTotals.count})</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#fff' }}>${reportTotals.principalUsd.toFixed(2)}</div>
          </div>
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>2% Payment Fee</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#d4af37' }}>-${reportTotals.paymentFeeUsd.toFixed(2)}</div>
          </div>
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>Referrals Left</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#fde047' }}>-${reportTotals.referralUsd.toFixed(2)}</div>
          </div>
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>5% Developer Fee</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#d4af37' }}>-${reportTotals.devFeeUsd.toFixed(2)}</div>
          </div>
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(212, 175, 55,0.08)', border: '1px solid rgba(212, 175, 55,0.28)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>Net Sweepable</div>
            {(() => {
              const unswept = reportItems.filter(
                (i) => !['completed', 'dispatched', 'sent'].includes(i.sweepStatus)
              );
              const remUsd = unswept.reduce((s, i) => s + Number(i.netSweepUsd || 0), 0);
              const remPhp = unswept.reduce((s, i) => s + Number(i.netSweepPhp || 0), 0);
              return (
                <div style={{ fontSize: '1rem', fontWeight: 900, color: '#d4af37' }}>
                  ${remUsd.toFixed(2)} <small style={{ fontSize: '0.72rem' }}>(₱{remPhp.toFixed(2)})</small>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Detailed Table */}
        {reportItems.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: 'var(--vx-text-muted)' }}>
            No Instant deposits found for this period.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--vx-border)', color: 'var(--vx-text-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '8px 10px', width: 32 }}>
                    <input
                      type="checkbox"
                      checked={sweepableUids.length > 0 && selectedUids.length === sweepableUids.length}
                      disabled={sweepableUids.length === 0}
                      onChange={handleToggleSelectAll}
                      title="Select all sweepable deposits"
                    />
                  </th>
                  <th style={{ padding: '8px 10px' }}>Order / Member</th>
                  <th style={{ padding: '8px 10px' }}>Principal</th>
                  <th style={{ padding: '8px 10px' }}>2% Fee</th>
                  <th style={{ padding: '8px 10px' }}>Referrals Left (Per Level)</th>
                  <th style={{ padding: '8px 10px' }}>5% Dev Fee</th>
                  <th style={{ padding: '8px 10px' }}>Net Sweep</th>
                  <th style={{ padding: '8px 10px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {reportItems.map((item) => {
                  const isSwept = ['completed', 'dispatched', 'sent'].includes(item.sweepStatus);
                  const isSelected = selectedUids.includes(item.uid);
                  return (
                  <tr key={item.uid} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '10px' }}>
                      {!isSwept ? (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOne(item.uid)}
                          title="Select deposit for Auto-Sweep"
                        />
                      ) : (
                        <CheckCircle2 size={14} color="#d4af37" />
                      )}
                    </td>
                    <td style={{ padding: '10px' }}>
                      <div style={{ fontWeight: 700, color: '#fff' }}>{item.packageName} ({item.uid})</div>
                      <div style={{ fontSize: '0.71rem', color: 'var(--vx-text-muted)' }}>@{item.username}</div>
                    </td>
                    <td style={{ padding: '10px', fontWeight: 700 }}>${item.principalUsd.toFixed(2)}</td>
                    <td style={{ padding: '10px', color: '#d4af37' }}>-${item.paymentFeeUsd.toFixed(2)}</td>
                    <td style={{ padding: '10px' }}>
                      <div style={{ color: '#fde047', fontWeight: 700 }}>-${item.referralUsd.toFixed(2)}</div>
                      {item.referralBreakdown?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                          {item.referralBreakdown.map((r, i) => (
                            <span key={i} style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: 999, background: 'rgba(212, 175, 55,0.08)', border: '1px solid rgba(212, 175, 55,0.2)', color: '#d4af37' }}>
                              L{r.level} @{r.beneficiaryUsername}: ${r.bonusUsd.toFixed(2)}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '10px', color: '#d4af37' }}>-${item.devFeeUsd.toFixed(2)}</td>
                    <td style={{ padding: '10px' }}>
                      <div style={{ fontWeight: 800, color: '#d4af37' }}>${item.netSweepUsd.toFixed(2)}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)' }}>₱{item.netSweepPhp.toFixed(2)}</div>
                    </td>
                    <td style={{ padding: '10px', textTransform: 'capitalize' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>{item.sweepStatus}</span>
                        {!isSwept && (
                          <button
                            type="button"
                            className="vx-btn-ghost"
                            disabled={runningBatch}
                            onClick={() => handleRunCycleNow([item.uid])}
                            style={{ width: 'auto', height: 24, padding: '0 8px', fontSize: '0.68rem' }}
                          >
                            Sweep
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* JDPay Withdrawal Monitoring */}
      <section className="vx-glass-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
              JDPay Withdrawal Monitoring
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--vx-text-muted)' }}>
              Monitor JDPay withdrawal disbursements (Successful or Failed) and retry failed payouts.
            </p>
          </div>
          <button
            type="button"
            className="vx-btn-ghost"
            onClick={loadGatewayData}
            style={{ width: 'auto', padding: '0 12px', height: 32, fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        {jdpayWithdrawals.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: 'var(--vx-text-muted)' }}>
            No JDPay withdrawal attempts recorded yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--vx-border)', color: 'var(--vx-text-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '8px 10px' }}>Withdrawal ID</th>
                  <th style={{ padding: '8px 10px' }}>Member</th>
                  <th style={{ padding: '8px 10px' }}>Receiving Account</th>
                  <th style={{ padding: '8px 10px' }}>Net PHP</th>
                  <th style={{ padding: '8px 10px' }}>Status</th>
                  <th style={{ padding: '8px 10px' }}>Trade No / Error</th>
                  <th style={{ padding: '8px 10px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {jdpayWithdrawals.map((w) => {
                  const isSuccess = w.status === 'completed' || w.status === 'approved' || ['completed', 'dispatched'].includes(w.ttpayDisbursement?.status);
                  return (
                    <tr key={w.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '10px', fontFamily: 'ui-monospace, monospace', fontSize: '0.72rem' }}>{w.id}</td>
                      <td style={{ padding: '10px', fontWeight: 700 }}>@{w.username}</td>
                      <td style={{ padding: '10px' }}>
                        <div>{w.payoutMethod}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)' }}>{w.payoutAccount}</div>
                      </td>
                      <td style={{ padding: '10px', fontWeight: 800, color: '#d4af37' }}>
                        ₱{Number(w.netPhp || 0).toFixed(2)}
                      </td>
                      <td style={{ padding: '10px' }}>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            background: isSuccess ? 'rgba(212, 175, 55,0.12)' : 'rgba(212, 175, 55,0.15)',
                            color: isSuccess ? '#d4af37' : '#d4af37',
                          }}
                        >
                          {isSuccess ? 'Successful' : 'Failed'}
                        </span>
                      </td>
                      <td style={{ padding: '10px', fontSize: '0.72rem', color: isSuccess ? 'var(--vx-text-muted)' : '#d4af37' }}>
                        {w.ttpayDisbursement?.tradeNo || w.lastDisbursementError || '—'}
                      </td>
                      <td style={{ padding: '10px' }}>
                        {!isSuccess && w.status === 'pending_approval' ? (
                          <button
                            type="button"
                            className="vx-btn-primary"
                            disabled={retryingWdId === w.id}
                            onClick={() => handleRetryJdpayWithdrawal(w.id)}
                            style={{ width: 'auto', height: 26, padding: '0 10px', fontSize: '0.7rem' }}
                          >
                            {retryingWdId === w.id ? 'Retrying...' : 'Retry JDPay'}
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
