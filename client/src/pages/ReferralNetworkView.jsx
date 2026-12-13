import React, { useEffect, useState } from 'react';
import { Award, Check, Copy, Share2, Users, Wallet } from 'lucide-react';

function getStoredUser() {
  try {
    const raw = localStorage.getItem('vaultx_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const TIERS = [
  { level: 1, title: 'Introducing Bonus', sub: 'Level 1 • Direct Referral', pct: 5, primary: true },
  { level: 2, title: 'Indirect Bonus', sub: 'Level 2 • Indirect Referral', pct: 3, primary: false },
  { level: 3, title: 'Indirect Bonus', sub: 'Level 3 • Indirect Referral', pct: 1, primary: false },
  { level: 4, title: 'Indirect Bonus', sub: 'Level 4 • Indirect Referral', pct: 1, primary: false },
];

export default function ReferralNetworkView({ onNavigateWithdrawals }) {
  const user = getStoredUser();
  const username = user?.username || 'member';
  const referralCode = user?.referralCode || username;
  const inviteUrl = `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`;

  const [copied, setCopied] = useState(false);
  const [refHistory, setRefHistory] = useState([]);
  const [summary, setSummary] = useState({
    directCount: 0,
    teamCount: 0,
    withdrawableUsd: 0,
    totalEarnedUsd: 0,
    byLevel: { 1: { count: 0, earned: 0 }, 2: { count: 0, earned: 0 }, 3: { count: 0, earned: 0 }, 4: { count: 0, earned: 0 } },
  });

  useEffect(() => {
    fetch(`/api/referrals/network?username=${encodeURIComponent(username)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const levels = data.levels || data.byLevel || {};
        setRefHistory(data.history || data.bonuses || data.transactions || []);
        setSummary({
          directCount: Number(data.directInvites ?? levels[1]?.count ?? 0),
          teamCount: Number(data.totalTeam ?? 0),
          withdrawableUsd: Number(data.withdrawableReferralUsd ?? data.withdrawableUsd ?? 0),
          totalEarnedUsd: Number(data.totalReferralEarnedUsd ?? data.totalEarnedUsd ?? 0),
          byLevel: {
            1: { count: Number(levels[1]?.count || 0), earned: Number(levels[1]?.earnedUsd || 0) },
            2: { count: Number(levels[2]?.count || 0), earned: Number(levels[2]?.earnedUsd || 0) },
            3: { count: Number(levels[3]?.count || 0), earned: Number(levels[3]?.earnedUsd || 0) },
            4: { count: Number(levels[4]?.count || 0), earned: Number(levels[4]?.earnedUsd || 0) },
          },
        });
      })
      .catch(() => {});
  }, [username]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join SafiraFX', text: 'Join my SafiraFX network:', url: inviteUrl });
      } catch {
        // ignore
      }
    } else {
      handleCopy();
    }
  };

  const fmt = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="sf-ref-bento">
      <style>{`
        .sf-ref-bento { display: flex; flex-direction: column; gap: 18px; }
        .sf-ref-top { display: grid; grid-template-columns: 1.45fr 1fr; gap: 18px; }
        .sf-ref-card {
          background: #14151a;
          border: 1px solid rgba(192, 198, 208, 0.12);
          border-radius: 20px;
          padding: 24px;
          position: relative;
          overflow: hidden;
        }
        .sf-ref-hero {
          background: radial-gradient(circle at 90% 10%, rgba(212, 175, 55, 0.2), transparent 50%), #14151a;
          border-color: rgba(212, 175, 55, 0.32);
        }
        .sf-ref-eyebrow {
          font-size: 0.7rem;
          letter-spacing: 0.12em;
          font-weight: 700;
          color: #f5d77f;
          text-transform: uppercase;
          margin-bottom: 8px;
        }
        .sf-ref-linkbox {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #0d0e12;
          border: 1px solid rgba(192, 198, 208, 0.16);
          border-radius: 14px;
          padding: 8px 10px 8px 16px;
          margin: 18px 0 14px;
        }
        .sf-ref-url {
          flex: 1;
          font-size: 0.84rem;
          color: #e5e7eb;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .sf-gold-pill {
          background: linear-gradient(135deg, #f5d77f, #d4af37);
          color: #111111;
          border: none;
          border-radius: 10px;
          padding: 9px 16px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .sf-silver-pill {
          background: rgba(192, 198, 208, 0.08);
          color: #e5e7eb;
          border: 1px solid rgba(192, 198, 208, 0.18);
          border-radius: 10px;
          padding: 9px 14px;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .sf-ref-tiers {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
        }
        .sf-tier-card {
          background: #14151a;
          border: 1px solid rgba(192, 198, 208, 0.12);
          border-radius: 18px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 14px;
        }
        .sf-tier-card.is-primary {
          background: linear-gradient(160deg, rgba(212, 175, 55, 0.14), #14151a 65%);
          border-color: rgba(212, 175, 55, 0.45);
        }
        .sf-tier-pct {
          font-size: 1.7rem;
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        @media (max-width: 1024px) {
          .sf-ref-top { grid-template-columns: 1fr; }
          .sf-ref-tiers { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 600px) {
          .sf-ref-tiers { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Top Bento Row */}
      <div className="sf-ref-top">
        <div className="sf-ref-card sf-ref-hero">
          <div className="sf-ref-eyebrow">SafiraFX Partner Program &bull; 4-Level Structure</div>
          <h2 style={{ fontSize: '1.45rem', margin: '0 0 6px', color: '#fff' }}>
            Invite Partners &amp; Earn Instant Commissions
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#9ca3af', margin: 0 }}>
            Share your personal invite link to earn 5% Introducing Bonus on direct referrals and 3% / 1% / 1% Indirect Bonus across Levels 2–4.
          </p>

          <div className="sf-ref-linkbox">
            <span className="sf-ref-url">{inviteUrl}</span>
            <button type="button" className="sf-gold-pill" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" className="sf-silver-pill" onClick={handleShare}>
              <Share2 size={14} /> Share
            </button>
          </div>

          <div style={{ fontSize: '0.73rem', color: '#c0c6d0' }}>
            Direct Referral withdrawals: Request within 24 hrs &bull; Credited following day &bull; Min $100 &bull; Less 5% fee
          </div>
        </div>

        <div className="sf-ref-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.78rem', color: '#9ca3af', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Wallet size={14} color="#f5d77f" /> Withdrawable Commission
              </span>
              <span style={{ fontSize: '0.72rem', color: '#c0c6d0' }}>Total Earned: ${fmt(summary.totalEarnedUsd)}</span>
            </div>
            <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#f5d77f', marginBottom: 14 }}>
              ${fmt(summary.withdrawableUsd)}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
            <div style={{ background: '#0d0e12', borderRadius: 12, padding: '10px 12px', border: '1px solid rgba(192,198,208,0.1)' }}>
              <div style={{ fontSize: '0.7rem', color: '#8b95a5' }}>Direct Invites (L1)</div>
              <strong style={{ fontSize: '1.1rem', color: '#fff' }}>{summary.directCount}</strong>
            </div>
            <div style={{ background: '#0d0e12', borderRadius: 12, padding: '10px 12px', border: '1px solid rgba(192,198,208,0.1)' }}>
              <div style={{ fontSize: '0.7rem', color: '#8b95a5' }}>Total Team (L1–L4)</div>
              <strong style={{ fontSize: '1.1rem', color: '#fff' }}>{summary.teamCount}</strong>
            </div>
          </div>

          <button type="button" className="sf-gold-pill" style={{ width: '100%', justifyContent: 'center' }} onClick={onNavigateWithdrawals}>
            Withdraw Commission →
          </button>
        </div>
      </div>

      {/* 4-Level Commission Tier Strip */}
      <div className="sf-ref-tiers">
        {TIERS.map((tier) => {
          const stats = summary.byLevel[tier.level] || { count: 0, earned: 0 };
          return (
            <div key={tier.level} className={`sf-tier-card ${tier.primary ? 'is-primary' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: tier.primary ? '#f5d77f' : '#9ca3af', fontWeight: 700 }}>
                    {tier.title.toUpperCase()}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#71717a', marginTop: 2 }}>{tier.sub}</div>
                </div>
                <span className="sf-tier-pct" style={{ color: tier.primary ? '#f5d77f' : '#ffffff' }}>
                  {tier.pct}%
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', paddingTop: 10, borderTop: '1px solid rgba(192,198,208,0.08)' }}>
                <span style={{ color: '#9ca3af', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Users size={13} /> {stats.count} members
                </span>
                <strong style={{ color: tier.primary ? '#f5d77f' : '#c0c6d0' }}>+${fmt(stats.earned)}</strong>
              </div>
            </div>
          );
        })}
      </div>
      {/* Referral Transaction History */}
      <div className="sf-ref-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', color: '#ffffff' }}>Referral Transaction History</h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#8b95a5' }}>
              Introducing Bonus (Level 1 • 5%) &amp; Indirect Bonus (Levels 2–4 • 3% / 1% / 1%)
            </p>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: '#0d0e12', color: '#71717a', textAlign: 'left' }}>
                <th style={{ padding: '10px 8px' }}>Date</th>
                <th style={{ padding: '10px 8px' }}>Category</th>
                <th style={{ padding: '10px 8px' }}>Level</th>
                <th style={{ padding: '10px 8px' }}>From Member</th>
                <th style={{ padding: '10px 8px' }}>Amount</th>
                <th style={{ padding: '10px 8px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {refHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#71717a', padding: 22 }}>
                    No referral transactions recorded yet.
                  </td>
                </tr>
              ) : (
                refHistory.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(192,198,208,0.06)', color: '#d1d5db' }}>
                    <td style={{ padding: '11px 8px' }}>{new Date(r.createdAt || Date.now()).toLocaleDateString()}</td>
                    <td style={{ padding: '11px 8px' }}>{Number(r.level) === 1 ? 'Introducing Bonus' : 'Indirect Bonus'}</td>
                    <td style={{ padding: '11px 8px' }}>Level {r.level || 1}</td>
                    <td style={{ padding: '11px 8px' }}>@{r.fromUsername || r.sourceUser || 'member'}</td>
                    <td style={{ padding: '11px 8px', color: '#f5d77f', fontWeight: 700 }}>+${fmt(r.amountUsd || r.bonusUsd || 0)}</td>
                    <td style={{ padding: '11px 8px' }}>
                      <span style={{ padding: '3px 9px', borderRadius: 999, fontSize: '0.7rem', background: 'rgba(212,175,55,0.16)', color: '#f5d77f' }}>
                        {r.status || 'Credited'}
                      </span>
                    </td>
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
