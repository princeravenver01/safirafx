import React, { useEffect, useState } from 'react';
import { Award, ArrowLeftRight, BadgePercent, Clock, Lock, ShieldCheck } from 'lucide-react';
import TransactionsView from './TransactionsView';

function getStoredUser() {
  try {
    const raw = localStorage.getItem('vaultx_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const CATEGORIES = [
  {
    id: 'daily_rewards',
    label: 'Daily Rewards',
    tag: 'MONDAYS ONLY',
    eta: 'Within 24 hrs',
    icon: BadgePercent,
    rule: 'Withdrawable on Mondays after Min. Days • Min $100 • Less 5%',
    comingSoon: false,
  },
  {
    id: 'introducing_bonus',
    label: 'Introducing Bonus',
    tag: 'L1 DIRECT • 5%',
    eta: 'Following day',
    icon: Award,
    rule: 'Request within 24 hrs • Credited following day • Min $100 • Less 5%',
    comingSoon: false,
  },
  {
    id: 'indirect_bonus',
    label: 'Indirect Bonus',
    tag: 'L2–L4 • 3/1/1%',
    eta: 'Within 24 hrs',
    icon: ArrowLeftRight,
    rule: 'Levels 2–4 Indirect Referral commissions • Min $100 • Less 5%',
    comingSoon: false,
  },
  {
    id: 'equity_credits',
    label: 'Equity Credits',
    tag: 'COMING SOON',
    eta: 'TBA',
    icon: Lock,
    rule: 'Equity Credits withdrawals will be enabled in a future release.',
    comingSoon: true,
  },
];

const METHODS = ['USDT TRC20', 'GCash', 'GoTyme', 'Maya'];
const PRESETS = [100, 250, 500, 1000];

export default function UserWithdrawalsHub() {
  const user = getStoredUser();
  const username = user?.username || 'member';
  const [selected, setSelected] = useState('daily_rewards');
  const [balanceUsd, setBalanceUsd] = useState(0);
  const [activeSubs, setActiveSubs] = useState([]);
  const [selectedSubId, setSelectedSubId] = useState('');
  const [anytimeOverride, setAnytimeOverride] = useState(false);
  const [accounts, setAccounts] = useState({ usdt: '', gcashNum: '', gcashName: '', gotymeNum: '', gotymeName: '', mayaNum: '', mayaName: '' });
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpStatus, setOtpStatus] = useState('');
  const [liveFx, setLiveFx] = useState({ rate: 58, secondsRemaining: 300 });

  useEffect(() => {
    const fetchFx = () => {
      fetch('/api/packages/live-php-rate')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.rate) setLiveFx(d); })
        .catch(() => {});
    };
    fetchFx();
    const id = setInterval(() => {
      setLiveFx((prev) => {
        if (prev.secondsRemaining <= 1) {
          fetchFx();
          return { ...prev, secondsRemaining: 300 };
        }
        return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const [amountUsd, setAmountUsd] = useState('100');
  const [payoutMethod, setPayoutMethod] = useState('USDT TRC20');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const token = localStorage.getItem('vaultx_token');
    Promise.all([
      fetch(`/api/packages/vip-wallet/${encodeURIComponent(username)}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch(`/api/packages/my?username=${encodeURIComponent(username)}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch('/api/packages/withdrawal-override').then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      token ? fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({}),
    ]).then(([wallet, myPkgs, ov, me]) => {
      setBalanceUsd(Number(wallet?.balanceUsd || 0));
      setAnytimeOverride(Boolean(ov?.allowAnytimeWithdrawals));
      const u = me?.user || user || {};
      const pa = u.payoutAccounts || u;
      setAccounts({
        usdt: pa.usdtAddress || pa.usdt_address || '',
        gcashNum: pa.gcashNumber || pa.gcash_number || '',
        gcashName: pa.gcashName || pa.gcash_name || '',
        gotymeNum: pa.gotymeNumber || pa.gotyme_number || '',
        gotymeName: pa.gotymeName || pa.gotyme_name || '',
        mayaNum: pa.mayaNumber || pa.maya_number || '',
        mayaName: pa.mayaName || pa.maya_name || '',
      });
      const rawPkgs = myPkgs?.packages || myPkgs?.items || myPkgs?.userPackages || [];
      const active = rawPkgs.filter((p) => p.status === 'active');
      setActiveSubs(active);
      if (active.length > 0) setSelectedSubId(String(active[0].uid || active[0].id || ''));
    });
  }, [username]);

  const getMethodInfo = (m) => {
    if (m === 'USDT TRC20') return { configured: Boolean(accounts.usdt), label: accounts.usdt || 'Not configured' };
    if (m === 'GCash') return { configured: Boolean(accounts.gcashNum), label: accounts.gcashNum ? `${accounts.gcashName || 'GCash'} • ${accounts.gcashNum}` : 'Not configured' };
    if (m === 'GoTyme') return { configured: Boolean(accounts.gotymeNum), label: accounts.gotymeNum ? `${accounts.gotymeName || 'GoTyme'} • ${accounts.gotymeNum}` : 'Not configured' };
    if (m === 'Maya') return { configured: Boolean(accounts.mayaNum), label: accounts.mayaNum ? `${accounts.mayaName || 'Maya'} • ${accounts.mayaNum}` : 'Not configured' };
    return { configured: false, label: 'Not configured' };
  };
  const selectedMethodInfo = getMethodInfo(payoutMethod);

  const activeCat = CATEGORIES.find((c) => c.id === selected) || CATEGORIES[0];
  const gross = Math.max(0, Number(amountUsd || 0));
  const fee = gross * 0.05;
  const net = Math.max(0, gross - fee);

  // Strict Daily Rewards eligibility check
  const isMondayPH = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', weekday: 'short' }).format(new Date()) === 'Mon';
  const selectedSub = activeSubs.find((s) => String(s.uid || s.id) === selectedSubId) || null;
  const subMinDays = Number(selectedSub?.minWithdrawalDays ?? selectedSub?.min_withdrawal_days ?? 0);
  const subElapsedDays = selectedSub
    ? Math.floor((Date.now() - new Date(selectedSub.activatedAt || selectedSub.createdAt || Date.now()).getTime()) / 86400000)
    : 0;
  const subEarned = Number(selectedSub?.earnedUsd || selectedSub?.totalEarnedUsd || 0);

  let dailyBlockReason = '';
  if (selected === 'daily_rewards') {
    if (!selectedSub) dailyBlockReason = 'Please select an active subscription to withdraw Daily Rewards.';
    else if (!anytimeOverride && subMinDays > 0 && subElapsedDays < subMinDays) {
      dailyBlockReason = `Minimum holding period not met (${subElapsedDays}/${subMinDays} days elapsed).`;
    } else if (!anytimeOverride && !isMondayPH) {
      dailyBlockReason = 'Daily Rewards withdrawals are only open on Mondays (PH time).';
    } else if (gross < 100) {
      dailyBlockReason = 'Minimum withdrawal is $100.00.';
    } else if (gross > subEarned) {
      dailyBlockReason = `Insufficient subscription earnings ($${subEarned.toFixed(2)} available).`;
    }
  }
  const canSubmit = selectedMethodInfo.configured && (selected === 'daily_rewards' ? !dailyBlockReason : (gross >= 100 && gross <= balanceUsd));

  const requestOtpAndOpen = async (e) => {
    e.preventDefault();
    if (activeCat.comingSoon || !canSubmit) return;
    setOtpCode('');
    setOtpStatus('Sending 6-digit OTP to your registered email...');
    setOtpModalOpen(true);
    try {
      const token = localStorage.getItem('vaultx_token');
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ email: user?.email, purpose: 'withdrawal' }),
      });
      setOtpStatus(res.ok ? `OTP sent to ${user?.email || 'your email'}. Enter the 6-digit code below.` : 'Enter the 6-digit OTP sent to your email.');
    } catch {
      setOtpStatus('Enter the 6-digit OTP sent to your email.');
    }
  };

  const confirmWithdrawWithOtp = async () => {
    if (!otpCode.trim()) {
      setOtpStatus('Please enter your 6-digit OTP code.');
      return;
    }
    setFeedback({ type: '', text: '' });
    setBusy(true);
    try {
      const endpoint =
        selected === 'daily_rewards' && selectedSubId
          ? `/api/packages/${encodeURIComponent(selectedSubId)}/withdraw`
          : '/api/packages/vip-wallet/withdraw';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, amountUsd: gross, payoutMethod, category: selected, packageUid: selectedSubId, otpCode: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.message || 'Unable to submit withdrawal.' });
      } else {
        setFeedback({ type: 'success', text: data.message || 'Withdrawal request submitted!' });
      }
      setOtpModalOpen(false);
    } catch {
      setFeedback({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`
        .sf-wd-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
        .sf-wd-cat {
          background: linear-gradient(160deg, #21180f, #17110c);
          border: 1px solid rgba(192, 198, 208, 0.12);
          border-radius: 18px;
          padding: 18px;
          text-align: left;
          cursor: pointer;
          transition: transform 0.18s ease, border-color 0.2s ease, box-shadow 0.2s ease;
          color: #fff4df;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
        }
        .sf-wd-cat:hover { transform: translateY(-2px); border-color: rgba(212, 175, 55, 0.35); }
        .sf-wd-cat.is-active {
          background: radial-gradient(circle at 90% 10%, rgba(212, 175, 55, 0.22), transparent 55%), #16100b;
          border-color: rgba(212, 175, 55, 0.65);
          box-shadow: 0 10px 28px rgba(212, 175, 55, 0.12), inset 0 1px 0 rgba(245, 215, 127, 0.25);
        }
        .sf-wd-tag {
          font-size: 0.64rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          padding: 3px 8px;
          border-radius: 999px;
          background: rgba(192, 198, 208, 0.1);
          color: #e7d5ba;
        }
        .sf-wd-cat.is-active .sf-wd-tag {
          background: rgba(212, 175, 55, 0.2);
          color: #ffcf7b;
        }
        .sf-wd-composer {
          display: grid;
          grid-template-columns: 1.35fr 0.95fr;
          gap: 18px;
        }
        .sf-wd-panel {
          background: #16100b;
          border: 1px solid rgba(192, 198, 208, 0.12);
          border-radius: 20px;
          padding: 24px;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.05);
        }
        .sf-wd-amount-input {
          width: 100%;
          padding: 14px 16px;
          border-radius: 14px;
          background: #0c0907;
          border: 1px solid rgba(192, 198, 208, 0.18);
          color: #ffffff;
          font-size: 1.25rem;
          font-weight: 700;
          outline: none;
        }
        .sf-wd-amount-input:focus { border-color: #efbc69; }
        .sf-chip-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
        .sf-chip {
          background: #241a11;
          border: 1px solid rgba(192, 198, 208, 0.14);
          color: #eadbc7;
          border-radius: 999px;
          padding: 6px 14px;
          font-size: 0.76rem;
          font-weight: 600;
          cursor: pointer;
        }
        .sf-chip.active, .sf-chip:hover {
          border-color: #efbc69;
          color: #ffcf7b;
          background: rgba(212, 175, 55, 0.12);
        }
        .sf-receipt-row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          border-bottom: 1px solid rgba(192, 198, 208, 0.08);
          font-size: 0.84rem;
          color: #c2b29e;
        }
        .sf-wd-btn {
          width: 100%;
          margin-top: 16px;
          background: linear-gradient(135deg, #ffcf7b 0%, #efbc69 55%, #9e7b1b 100%);
          color: #111111;
          border: none;
          border-radius: 14px;
          padding: 13px 20px;
          font-weight: 800;
          font-size: 0.9rem;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(212, 175, 55, 0.25);
        }
        @media (max-width: 980px) {
          .sf-wd-grid { grid-template-columns: repeat(2, 1fr); }
          .sf-wd-composer { grid-template-columns: 1fr; }
        }
        @media (max-width: 600px) { .sf-wd-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* 4 Category Cards */}
      <div className="sf-wd-grid">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = selected === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              className={`sf-wd-cat ${isActive ? 'is-active' : ''}`}
              onClick={() => {
                setSelected(cat.id);
                setFeedback({ type: '', text: '' });
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Icon size={20} color={isActive ? '#ffcf7b' : '#e7d5ba'} />
                <span className="sf-wd-tag">{cat.tag}</span>
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: isActive ? '#ffcf7b' : '#ffffff', marginBottom: 4 }}>
                {cat.label}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#c2b29e', lineHeight: 1.45 }}>{cat.rule}</div>
            </button>
          );
        })}
      </div>

      {/* 2-Column Modern Withdrawal Composer */}
      {activeCat.comingSoon ? (
        <div className="sf-wd-panel" style={{ textAlign: 'center', padding: '44px 24px' }}>
          <Clock size={28} color="#ffcf7b" style={{ marginBottom: 10 }} />
          <h3 style={{ margin: '0 0 6px', color: '#fff' }}>Equity Credits — Coming Soon</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#c2b29e' }}>
            Equity Credits withdrawals and tracking will be enabled in an upcoming release.
          </p>
        </div>
      ) : (
        <form onSubmit={requestOtpAndOpen} className="sf-wd-composer">
          <div className="sf-wd-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#ffcf7b', fontWeight: 700, letterSpacing: '0.1em' }}>
                  {activeCat.label.toUpperCase()}
                </div>
                <h2 style={{ fontSize: '1.25rem', margin: '3px 0 0', color: '#fff' }}>Payout details</h2>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', color: '#c2b29e' }}>Available</div>
                <strong style={{ fontSize: '1.2rem', color: '#ffcf7b' }}>
                  ${(selected === 'daily_rewards' ? subEarned : balanceUsd).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </strong>
              </div>
            </div>

            {selected === 'daily_rewards' && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#c2b29e', marginBottom: 6 }}>
                  Select Active Subscription
                </label>
                <select
                  className="sf-wd-amount-input"
                  style={{ fontSize: '0.9rem', padding: '11px 14px' }}
                  value={selectedSubId}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  required
                >
                  {activeSubs.length === 0 ? (
                    <option value="">No active subscriptions found</option>
                  ) : (
                    activeSubs.map((s) => (
                      <option key={s.uid || s.id} value={String(s.uid || s.id)}>
                        {s.packageName || s.name} — Earned: ${Number(s.earnedUsd || s.totalEarnedUsd || 0).toFixed(2)}
                      </option>
                    ))
                  )}
                </select>
                <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: '#0c0907', border: '1px solid rgba(192,198,208,0.12)', display: 'grid', gap: 5, fontSize: '0.74rem' }}>
                  <div style={{ color: selectedSub ? '#ffcf7b' : '#c2b29e' }}>
                    {selectedSub ? '✓' : '○'} Active subscription selected
                  </div>
                  <div style={{ color: (selectedSub && (subMinDays === 0 || subElapsedDays >= subMinDays)) ? '#ffcf7b' : '#c2b29e' }}>
                    {(selectedSub && (subMinDays === 0 || subElapsedDays >= subMinDays)) ? '✓' : '○'} Minimum holding period ({subElapsedDays}/{subMinDays} days elapsed)
                  </div>
                  <div style={{ color: isMondayPH ? '#ffcf7b' : '#c2b29e' }}>
                    {isMondayPH ? '✓' : '○'} Monday withdrawal window (PH time, excl. PH holidays)
                  </div>
                  <div style={{ color: (gross >= 100 && gross <= subEarned) ? '#ffcf7b' : '#c2b29e' }}>
                    {(gross >= 100 && gross <= subEarned) ? '✓' : '○'} Minimum $100.00 &amp; within earned balance (${subEarned.toFixed(2)})
                  </div>
                </div>
              </div>
            )}

            {selected !== 'daily_rewards' && !activeCat.comingSoon && (
              <div style={{ marginBottom: 16, padding: '10px 12px', borderRadius: 12, background: '#0c0907', border: '1px solid rgba(192,198,208,0.12)', display: 'grid', gap: 5, fontSize: '0.74rem' }}>
                <div style={{ color: '#ffcf7b' }}>✓ Withdrawable after 24 hours from commission credit</div>
                <div style={{ color: '#ffcf7b' }}>
                  {selected === 'introducing_bonus'
                    ? '✓ Credited the following day (Level 1 Direct • 5%)'
                    : '✓ Credited within 24 hours (Levels 2–4 • 3% / 1% / 1%)'}
                </div>
                <div style={{ color: (gross >= 100 && gross <= balanceUsd) ? '#ffcf7b' : '#c2b29e' }}>
                  {(gross >= 100 && gross <= balanceUsd) ? '✓' : '○'} Minimum $100.00 &amp; within available balance (${balanceUsd.toFixed(2)})
                </div>
                <div style={{ color: '#e7d5ba' }}>✓ 5% Admin Fee applied per withdrawal</div>
              </div>
            )}

            <label style={{ display: 'block', fontSize: '0.76rem', color: '#c2b29e', marginBottom: 6 }}>
              Withdrawal Amount (USD • Min $100)
            </label>
            <input
              type="number"
              min="100"
              step="1"
              className="sf-wd-amount-input"
              value={amountUsd}
              onChange={(e) => setAmountUsd(e.target.value)}
              required
            />
            <div className="sf-chip-row">
              {PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`sf-chip ${Number(amountUsd) === amt ? 'active' : ''}`}
                  onClick={() => setAmountUsd(String(amt))}
                >
                  ${amt}
                </button>
              ))}
              {balanceUsd >= 100 && (
                <button type="button" className="sf-chip" onClick={() => setAmountUsd(String(Math.floor(balanceUsd)))}>
                  Max
                </button>
              )}
            </div>

            <label style={{ display: 'block', fontSize: '0.76rem', color: '#c2b29e', margin: '18px 0 8px' }}>
              Payout Destination
            </label>
            <div className="sf-chip-row" style={{ marginTop: 0 }}>
              {METHODS.map((m) => {
                const info = getMethodInfo(m);
                return (
                  <button
                    key={m}
                    type="button"
                    disabled={!info.configured}
                    className={`sf-chip ${payoutMethod === m && info.configured ? 'active' : ''}`}
                    style={!info.configured ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}
                    onClick={() => info.configured && setPayoutMethod(m)}
                    title={info.configured ? info.label : 'Configure in Security & Receiving Accounts first'}
                  >
                    {m} {!info.configured && '(Not Set)'}
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 12, background: '#0c0907', border: '1px solid rgba(192,198,208,0.12)', fontSize: '0.76rem' }}>
              <span style={{ color: '#c2b29e' }}>Receiving Account: </span>
              <strong style={{ color: selectedMethodInfo.configured ? '#ffcf7b' : '#c2b29e' }}>
                {selectedMethodInfo.configured ? selectedMethodInfo.label : 'Not configured — set up in Security & Receiving Accounts'}
              </strong>
            </div>

            {feedback.text && (
              <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 12, fontSize: '0.82rem', background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.35)', color: '#ffcf7b' }}>
                {feedback.text}
              </div>
            )}
          </div>

          <div className="sf-wd-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <ShieldCheck size={17} color="#ffcf7b" />
                <h3 style={{ margin: 0, fontSize: '1rem', color: '#fff' }}>Payout summary</h3>
              </div>

              <div className="sf-receipt-row">
                <span>Category</span>
                <strong style={{ color: '#fff' }}>{activeCat.label}</strong>
              </div>
              <div className="sf-receipt-row">
                <span>Method</span>
                <strong style={{ color: '#fff' }}>{payoutMethod}</strong>
              </div>
              <div className="sf-receipt-row">
                <span>Estimated Credit</span>
                <strong style={{ color: '#e7d5ba' }}>{activeCat.eta}</strong>
              </div>
              <div className="sf-receipt-row">
                <span>Gross Amount</span>
                <strong style={{ color: '#fff' }}>${gross.toFixed(2)}</strong>
              </div>
              <div className="sf-receipt-row">
                <span>Withdrawal Fee (5%)</span>
                <strong style={{ color: '#e7d5ba' }}>-${fee.toFixed(2)}</strong>
              </div>
              <div className="sf-receipt-row">
                <span>Live FX Rate (5m lock)</span>
                <strong style={{ color: '#e7d5ba' }}>
                  ₱{Number(liveFx.rate).toFixed(2)} ({Math.floor(liveFx.secondsRemaining / 60)}m {String(liveFx.secondsRemaining % 60).padStart(2, '0')}s)
                </strong>
              </div>
              <div className="sf-receipt-row" style={{ borderBottom: 'none', paddingTop: 14 }}>
                <span style={{ color: '#fff', fontWeight: 700 }}>Net Receive</span>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: '1.25rem', color: '#ffcf7b', display: 'block' }}>${net.toFixed(2)}</strong>
                  {payoutMethod !== 'USDT TRC20' && (
                    <span style={{ fontSize: '0.76rem', color: '#e7d5ba' }}>
                      ≈ ₱{(net * Number(liveFx.rate)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="sf-wd-btn"
              disabled={busy || !canSubmit}
              style={{ opacity: busy || !canSubmit ? 0.45 : 1, cursor: busy || !canSubmit ? 'not-allowed' : 'pointer' }}
            >
              {busy ? 'Submitting Request...' : `Confirm ${activeCat.label} Withdrawal`}
            </button>
          </div>
        </form>
      )}

      {/* Email OTP Verification Modal */}
      {otpModalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={() => setOtpModalOpen(false)}
        >
          <div
            className="mg-otp" style={{ background: '#17110c', border: '1px solid rgba(212,175,55,0.48)', borderRadius: 22, padding: 26, width: '100%', maxWidth: 400, color: '#fff' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: '0.68rem', color: '#ffcf7b', fontWeight: 700, letterSpacing: '0.1em' }}>SECURITY VERIFICATION</div>
                <h3 style={{ margin: '3px 0 0', fontSize: '1.15rem' }}>Email OTP Required</h3>
              </div>
              <button type="button" onClick={() => setOtpModalOpen(false)} style={{ background: 'none', border: 'none', color: '#c2b29e', fontSize: 18, cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#c2b29e', margin: '0 0 14px' }}>{otpStatus}</p>
            <input
              type="text"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              className="sf-wd-amount-input"
              style={{ textAlign: 'center', letterSpacing: '0.35em', marginBottom: 14 }}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
            />
            <button type="button" className="sf-wd-btn" style={{ marginTop: 0 }} disabled={busy} onClick={confirmWithdrawWithOtp}>
              {busy ? 'Verifying...' : 'Verify OTP & Confirm Withdrawal'}
            </button>
          </div>
        </div>
      )}

      {/* Merged Transactions Ledger at the Very Bottom */}
      <TransactionsView />
    </div>
  );
}
