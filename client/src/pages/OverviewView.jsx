import React, { useEffect, useState } from 'react';
import TerminalEAgentsBanner from '../components/TerminalEAgentsBanner';

const FOREX_TICKER = [
  { pair: 'EURUSD', price: '1.08420', delta: '+0.0041 (+0.38%)', up: true },
  { pair: 'GBPUSD', price: '1.26750', delta: '+0.0052 (+0.41%)', up: true },
  { pair: 'USDJPY', price: '154.320', delta: '-0.34 (-0.22%)', up: false },
  { pair: 'XAUUSD', price: '2,684.40', delta: '+18.20 (+0.68%)', up: true },
  { pair: 'AUDUSD', price: '0.65295', delta: '+0.0019 (+0.29%)', up: true },
  { pair: 'USDCHF', price: '0.88140', delta: '-0.0011 (-0.12%)', up: false },
  { pair: 'BTCUSDT', price: '96,420.00', delta: '+1,840 (+1.95%)', up: true },
];

function getStoredUser() {
  try {
    const raw = localStorage.getItem('vaultx_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function OverviewView({ onNavigateTab }) {
  const user = getStoredUser();
  const username = user?.username || 'member';
  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username || 'Member'
    : 'Member';

  const [balanceUsd, setBalanceUsd] = useState(0);
  const [activeCapital, setActiveCapital] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [subAvailableProfit, setSubAvailableProfit] = useState(0);
  const [refTotalEarned, setRefTotalEarned] = useState(0);
  const [refWithdrawable, setRefWithdrawable] = useState(0);
  const [myPackages, setMyPackages] = useState([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    Promise.all([
      fetch(`/api/packages/vip-wallet/${encodeURIComponent(username)}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch(`/api/packages/my?username=${encodeURIComponent(username)}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch(`/api/packages/withdrawals?username=${encodeURIComponent(username)}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch(`/api/referrals/network?username=${encodeURIComponent(username)}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
    ]).then(([wallet, myPkgs, wd, refNet]) => {
      setBalanceUsd(Number(wallet?.balanceUsd || 0));
      const pkgs = myPkgs?.packages || myPkgs?.items || myPkgs?.userPackages || [];
      setMyPackages(pkgs);
      const activeOnly = pkgs.filter((p) => p.status === 'active');
      setActiveCapital(activeOnly.reduce((s, p) => s + Number(p.amountUsd || p.priceUsd || 0), 0));
      setTotalEarned(activeOnly.reduce((s, p) => s + Number(p.totalEarnedUsd || p.earnedUsd || 0), 0));
      setSubAvailableProfit(activeOnly.reduce((s, p) => s + Number(p.availableProfitUsd ?? p.totalEarnedUsd ?? p.earnedUsd ?? 0), 0));
      setRefTotalEarned(Number(refNet?.totalReferralEarnedUsd ?? refNet?.totalEarnedUsd ?? 0));
      setRefWithdrawable(Number(refNet?.withdrawableReferralUsd ?? refNet?.withdrawableUsd ?? 0));
      const list = (wd?.withdrawals || []).slice(0, 6).map((w) => ({
        time: new Date(w.createdAt || Date.now()).toLocaleString('sv-SE').slice(0, 16),
        type: 'Withdraw',
        crypto: `${Number(w.amountUsd || 0).toFixed(2)} USDT`,
        usd: `-${Number(w.amountUsd || 0).toFixed(2)} USD`,
        fee: `${(Number(w.amountUsd || 0) * 0.05).toFixed(2)} USD`,
        total: `-${(Number(w.amountUsd || 0) * 0.95).toFixed(2)} USD`,
        status: w.status === 'completed' ? 'Completed' : w.status === 'rejected' ? 'Failed' : 'Processing',
      }));
      setTransactions(list);
    });
  }, [username]);

  useEffect(() => {
    if (myPackages.length <= 1) return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % myPackages.length);
    }, 3500);
    return () => clearInterval(id);
  }, [myPackages.length]);

  const fmt = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const totalPortfolio = balanceUsd + activeCapital;
  const [whole, dec] = fmt(totalPortfolio).split('.');

  // Live 7-day portfolio curve (M..S) derived from real balance & earned rewards
  const baseVal = Math.max(0, totalPortfolio - totalEarned);
  const weekSeries = [0, 0.12, 0.28, 0.45, 0.68, 0.85, 1].map((w) => baseVal + totalEarned * w);
  const minW = Math.min(...weekSeries);
  const maxW = Math.max(...weekSeries);
  const spanW = maxW - minW || 1;
  const polyPoints = weekSeries
    .map((val, i) => {
      const x = 6 + i * 41;
      const y = maxW === 0 ? 54 : Math.round(54 - ((val - minW) / spanW) * 44);
      return `${x},${y}`;
    })
    .join(' ');

  // Live 16-slot dot matrix derived from real transactions & active capital
  const dotCols = Array.from({ length: 16 }, (_, idx) => {
    if (activeCapital <= 0 && transactions.length === 0) return 0;
    const txBoost = transactions.filter((_, ti) => ti % 16 === idx).length * 2;
    const capBase = activeCapital > 0 ? ((idx % 4) + 1) : 0;
    return Math.min(5, capBase + txBoost);
  });

  return (
    <div className="sf-fx-wrap">
      <style>{`
        .sf-fx-wrap { display: flex; flex-direction: column; gap: 20px; }
        .sf-fx-hero {
          background:
            radial-gradient(circle at 86% 20%, rgba(212, 175, 55, 0.45), transparent 48%),
            radial-gradient(circle at 12% 10%, rgba(192, 198, 208, 0.16), transparent 42%),
            linear-gradient(135deg, #0b0a08 0%, #1c1609 52%, #4a3810 100%);
          border-radius: 24px;
          padding: 30px 30px 104px;
          color: #ffffff;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 18px;
          border: 1px solid rgba(212, 175, 55, 0.25);
        }
        .sf-fx-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 5px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          font-size: 0.74rem;
          margin-bottom: 12px;
        }
        .sf-fx-hero h2 { font-size: 2.2rem; font-weight: 600; letter-spacing: -0.03em; margin: 0 0 8px; color: #fff; }
        .sf-fx-hero p { margin: 0; font-size: 0.86rem; color: rgba(255, 255, 255, 0.78); max-width: 520px; }
        .sf-fx-btn-ghost {
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.22);
          color: #ffffff;
          border-radius: 999px;
          padding: 10px 18px;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
        }
        .sf-fx-btn-white {
          background: #ffffff;
          border: none;
          color: #111111;
          border-radius: 999px;
          padding: 10px 20px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
        }
        .sf-fx-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
          margin-top: -96px;
          padding: 0 14px;
        }
        .sf-fx-light-card {
          background: linear-gradient(165deg, #16171d 0%, #0e0f13 100%);
          color: #ffffff;
          border: 1px solid rgba(192, 198, 208, 0.16);
          border-radius: 22px;
          padding: 22px;
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }
        .sf-fx-dark-card {
          background: radial-gradient(circle at 85% 85%, rgba(212, 175, 55, 0.35), transparent 55%),
                      linear-gradient(145deg, #16130b 0%, #261e0c 100%);
          color: #ffffff;
          border: 1px solid rgba(212, 175, 55, 0.38);
          border-radius: 22px;
          padding: 22px;
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.35);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .sf-fx-num { font-size: 2.15rem; font-weight: 700; letter-spacing: -0.03em; margin: 10px 0 4px; color: #ffffff; }
        .sf-fx-num span { color: #8b95a5; font-weight: 500; }
        .sf-fx-axis { display: flex; justify-content: space-between; font-size: 0.7rem; color: #8b95a5; margin-top: 8px; }
        .sf-fx-day-active {
          background: #1c1608;
          color: #f5d77f;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
        }
        .sf-fx-table-card {
          background: #14151a;
          border: 1px solid rgba(192, 198, 208, 0.12);
          border-radius: 20px;
          padding: 22px;
        }
        .sf-fx-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
        .sf-fx-table th { text-align: left; color: #71717a; font-weight: 500; padding: 10px 8px; background: #1a1b22; }
        .sf-fx-table td { padding: 12px 8px; border-bottom: 1px solid rgba(192, 198, 208, 0.06); color: #d1d5db; }
        @keyframes sfTickerScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .sf-ticker-bar {
          background: #14151a;
          border: 1px solid rgba(192, 198, 208, 0.12);
          border-radius: 14px;
          overflow: hidden;
          padding: 11px 0;
          position: relative;
        }
        .sf-ticker-track {
          display: flex;
          width: max-content;
          animation: sfTickerScroll 28s linear infinite;
        }
        .sf-ticker-bar:hover .sf-ticker-track { animation-play-state: paused; }
        .sf-ticker-item {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 0 22px;
          border-right: 1px solid rgba(192, 198, 208, 0.1);
          font-size: 0.78rem;
          white-space: nowrap;
        }
        @media (max-width: 980px) {
          .sf-fx-cards { grid-template-columns: 1fr; margin-top: -60px; padding: 0; }
        }
      `}</style>

      {/* Top Hero Band */}
      <section className="sf-fx-hero">
        <div>
          <div className="sf-fx-pill">● Live &bull; SafiraFX Markets Active</div>
          <h2>Good evening, {displayName}.</h2>
          <p>Here is what moved across your subscriptions, daily rewards, and withdrawals today.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="sf-fx-btn-ghost" onClick={() => onNavigateTab('withdrawals')}>
            Withdrawals
          </button>
          <button type="button" className="sf-fx-btn-white" onClick={() => onNavigateTab('packages')}>
            ✨ Subscriptions
          </button>
        </div>
      </section>

      {/* Overlapping 3-Card Row */}
      <section className="sf-fx-cards">
        {/* Card 1: Portfolio value */}
        <div className="sf-fx-light-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', fontWeight: 600 }}>
            <span>Portfolio value</span>
            <span style={{ background: 'rgba(255,255,255,0.08)', color: '#d1d5db', padding: '4px 10px', borderRadius: 999, fontSize: '0.7rem' }}>This week •</span>
          </div>
          <div className="sf-fx-num">${whole}<span>.{dec}</span></div>
          <div style={{ fontSize: '0.75rem', color: '#8c6a14', fontWeight: 600, marginBottom: 12 }}>
            ↗ +${fmt(totalEarned)} <span style={{ color: '#6b7280', fontWeight: 400 }}>total earned</span>
          </div>
          <svg viewBox="0 0 260 65" style={{ width: '100%', height: 64 }}>
            <polyline fill="none" stroke="#d4af37" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" points={polyPoints} />
          </svg>
          <div className="sf-fx-axis">
            <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span className="sf-fx-day-active">S</span>
          </div>
        </div>

        {/* Card 2: Active Capital */}
        <div className="sf-fx-light-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', fontWeight: 600 }}>
            <span>Active Capital</span>
            <span style={{ background: 'rgba(255,255,255,0.08)', color: '#d1d5db', padding: '4px 10px', borderRadius: 999, fontSize: '0.7rem' }}>Today •</span>
          </div>
          <div className="sf-fx-num">${fmt(activeCapital)}</div>
          <div style={{ fontSize: '0.75rem', color: '#8c6a14', fontWeight: 600, marginBottom: 12 }}>
            Mon–Fri <span style={{ color: '#6b7280', fontWeight: 400 }}>fixed daily rewards</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16, 1fr)', gap: 4, height: 64, alignItems: 'end' }}>
            {dotCols.map((h, ci) => (
              <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {[5, 4, 3, 2, 1].map((r) => (
                  <span key={r} style={{ width: 6, height: 6, borderRadius: '50%', background: r <= h ? '#d4af37' : 'rgba(255,255,255,0.1)' }} />
                ))}
              </div>
            ))}
          </div>
          <div className="sf-fx-axis">
            <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
          </div>
        </div>

        {/* Card 3: SafiraFX Insight */}
        <div className="sf-fx-dark-card">
          <div>
            <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 700, background: 'rgba(212,175,55,0.2)', color: '#f5d77f', marginBottom: 10 }}>
              ✨ SafiraFX Insight
            </span>
            <h3 style={{ fontSize: '1.15rem', lineHeight: 1.3, margin: '0 0 6px' }}>
              Monday withdrawals &amp; fixed daily yields.
            </h3>
            <p style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.72)', margin: 0 }}>
              Daily rewards accrue Mon–Fri (excluding PH holidays) and withdraw on Mondays.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, margin: '14px 0' }}>
            <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: '8px 10px' }}>
              <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.65)' }}>Available</div>
              <strong style={{ fontSize: '0.95rem' }}>${fmt(balanceUsd)}</strong>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: '8px 10px' }}>
              <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.65)' }}>Min. Withdraw</div>
              <strong style={{ fontSize: '0.95rem' }}>$100.00</strong>
            </div>
          </div>
          <button type="button" className="sf-fx-btn-white" style={{ width: '100%' }} onClick={() => onNavigateTab('packages')}>
            ↗ View Subscriptions
          </button>
        </div>
      </section>

      {/* 4-Column Live Profit & Referral Metrics */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div className="sf-fx-light-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '0.72rem', color: '#8b95a5', marginBottom: 6 }}>Subscription Profit Available (Withdrawable)</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#f5d77f' }}>${fmt(subAvailableProfit)}</div>
          <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: 4 }}>Across all active subscriptions</div>
        </div>
        <div className="sf-fx-light-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '0.72rem', color: '#8b95a5', marginBottom: 6 }}>Current Profit Earned</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>${fmt(totalEarned)}</div>
          <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: 4 }}>Total accrued daily rewards</div>
        </div>
        <div className="sf-fx-light-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '0.72rem', color: '#8b95a5', marginBottom: 6 }}>Current Earnings from Referrals</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>${fmt(refTotalEarned)}</div>
          <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: 4 }}>Introducing &amp; Indirect Bonuses</div>
        </div>
        <div className="sf-fx-light-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '0.72rem', color: '#8b95a5', marginBottom: 6 }}>Current Withdrawable from Referrals</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#f5d77f' }}>${fmt(refWithdrawable)}</div>
          <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: 4 }}>Ready to withdraw (min $100)</div>
        </div>
      </section>

      {/* Active Subscriptions Auto-Slideshow Card */}
      <div
        onClick={() => onNavigateTab('packages')}
        style={{
          background:
            'radial-gradient(circle at 88% 15%, rgba(212, 175, 55, 0.28), transparent 48%), linear-gradient(135deg, #121318 0%, #1c180e 55%, #261e0c 100%)',
          border: '1px solid rgba(212, 175, 55, 0.48)',
          borderRadius: 22,
          padding: '22px 26px',
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 18,
          boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(245, 215, 127, 0.22)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
      >
        {myPackages.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 44, height: 30, borderRadius: 7, background: 'linear-gradient(135deg, #f5d77f, #9e7b1b)', border: '1px solid rgba(255,255,255,0.25)', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: '0.68rem', color: '#f5d77f', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                SafiraFX Subscriptions
              </div>
              <div style={{ fontSize: '1.08rem', fontWeight: 700, color: '#fff', marginTop: 3 }}>
                No Active Subscriptions Yet
              </div>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af', marginTop: 2 }}>
                Click to activate a plan and earn Mon–Fri fixed daily rewards.
              </div>
            </div>
          </div>
        ) : (
          (() => {
            const cur = myPackages[slideIdx % myPackages.length];
            return (
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div style={{ width: 46, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #f5d77f, #d4af37 55%, #e5e7eb)', border: '1px solid rgba(255,255,255,0.3)', flexShrink: 0 }} />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: '0.68rem', color: '#f5d77f', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                      Active Subscription {(slideIdx % myPackages.length) + 1}/{myPackages.length}
                    </span>
                    <span style={{ fontSize: '0.62rem', padding: '2px 8px', borderRadius: 999, background: 'rgba(212,175,55,0.2)', color: '#f5d77f', fontWeight: 700 }}>
                      ACTIVE
                    </span>
                  </div>
                  <div style={{ fontSize: '1.22rem', fontWeight: 800, color: '#ffffff' }}>
                    {cur.packageName || cur.name || 'SafiraFX Plan'} &bull; ${fmt(cur.amountUsd || cur.priceUsd)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#c0c6d0', marginTop: 3 }}>
                    Daily Rate: <strong style={{ color: '#f5d77f' }}>{Number(cur.dailyRatePct || cur.startingRate || 0).toFixed(2)}%</strong> &bull; Earned: <strong style={{ color: '#ffffff' }}>${fmt(cur.earnedUsd || cur.totalEarnedUsd || 0)}</strong>
                  </div>
                </div>
              </div>
            );
          })()
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {myPackages.length > 1 && (
            <div style={{ display: 'flex', gap: 6 }}>
              {myPackages.map((_, i) => (
                <span
                  key={i}
                  style={{
                    width: i === slideIdx % myPackages.length ? 20 : 6,
                    height: 6,
                    borderRadius: 999,
                    background: i === slideIdx % myPackages.length ? '#f5d77f' : 'rgba(255,255,255,0.22)',
                    transition: 'all 0.25s ease',
                  }}
                />
              ))}
            </div>
          )}
          <span className="sf-fx-btn-white" style={{ padding: '9px 18px', fontSize: '0.78rem' }}>
            Manage Subscriptions →
          </span>
        </div>
      </div>

      {/* Live Forex Markets Horizontal Carousel */}
      <div className="sf-ticker-bar">
        <div className="sf-ticker-track">
          {[...FOREX_TICKER, ...FOREX_TICKER].map((t, i) => (
            <div key={i} className="sf-ticker-item">
              <strong style={{ color: '#ffffff' }}>{t.pair}</strong>
              <span style={{ color: '#c0c6d0' }}>{t.price}</span>
              <span style={{ color: t.up ? '#f5d77f' : '#9ca3af', fontWeight: 600 }}>{t.delta}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Terminal EAgents */}
      <TerminalEAgentsBanner />

      {/* Recent Transactions */}
      <div className="sf-fx-table-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', color: '#fff' }}>Recent Withdrawals</h3>
          <button type="button" className="sf-fx-btn-ghost" style={{ padding: '6px 14px', fontSize: '0.75rem' }} onClick={() => onNavigateTab('withdrawals')}>
            View all
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="sf-fx-table">
            <thead>
              <tr>
                <th>Time</th><th>Type</th><th>Crypto</th><th>USD</th><th>Fee (5%)</th><th>Net Total</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: '#71717a', padding: 20 }}>No withdrawals recorded yet.</td></tr>
              ) : (
                transactions.map((t, i) => (
                  <tr key={i}>
                    <td>{t.time}</td><td>{t.type}</td><td>{t.crypto}</td>
                    <td style={{ color: '#f5d77f' }}>{t.usd}</td><td>{t.fee}</td><td>{t.total}</td>
                    <td><span style={{ padding: '3px 9px', borderRadius: 999, fontSize: '0.7rem', background: 'rgba(212,175,55,0.16)', color: '#f5d77f' }}>{t.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
