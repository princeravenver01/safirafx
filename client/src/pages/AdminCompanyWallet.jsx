import React, { useCallback, useEffect, useState } from 'react';
import { Building2, RefreshCw, Wallet } from 'lucide-react';

export default function AdminCompanyWallet() {
  const [data, setData] = useState({ balanceUsd: 0, transactions: [] });
  const [loading, setLoading] = useState(true);

  const loadWallet = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/packages/admin/company-wallet');
      const json = await res.json();
      if (res.ok && json) {
        setData({
          balanceUsd: Number(json.balanceUsd || 0),
          transactions: Array.isArray(json.transactions) ? json.transactions : [],
        });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  return (
    <div className="vx-ov-page" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        className="vx-glass-card"
        style={{
          padding: 24,
          borderRadius: 20,
          background: 'radial-gradient(circle at top right, rgba(212, 175, 55, 0.14), rgba(17, 20, 17, 0.96) 65%)',
          border: '1px solid rgba(212, 175, 55, 0.28)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', fontWeight: 800, color: '#d4af37', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            <Building2 size={14} /> Company Wallet (VIP Wallet Funnel)
          </div>
          <div style={{ fontSize: '2.3rem', fontWeight: 900, color: '#fff', marginTop: 4 }}>
            ${Number(data.balanceUsd || 0).toFixed(2)}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--vx-text-muted)', marginTop: 4 }}>
            Total funds funneled from packages activated using users&apos; VIP Wallet balances.
          </div>
        </div>
        <button type="button" className="vx-icon-action" onClick={loadWallet} title="Refresh">
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="vx-glass-card" style={{ padding: 20, borderRadius: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Wallet size={16} style={{ color: '#d4af37' }} />
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
            VIP Wallet Package Activation Ledger ({data.transactions.length})
          </h3>
        </div>

        {loading ? (
          <div style={{ fontSize: '0.82rem', color: 'var(--vx-text-muted)' }}>Loading Company Wallet...</div>
        ) : data.transactions.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: 'var(--vx-text-muted)' }}>
            No packages have been activated using VIP Wallet balance yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.transactions.map((tx) => (
              <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#fff' }}>
                    {tx.packageName} ({tx.uid}) • @{tx.username}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)', marginTop: 2 }}>
                    {new Date(tx.createdAt).toLocaleString()}
                  </div>
                </div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#d4af37' }}>
                  +${Number(tx.amountUsd || 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
