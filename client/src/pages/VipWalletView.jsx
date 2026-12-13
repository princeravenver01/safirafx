import React, { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  QrCode,
  ScanLine,
  Send,
  Sparkles,
  Wallet,
} from 'lucide-react';

export default function VipWalletView() {
  const username = (() => {
    try {
      return JSON.parse(localStorage.getItem('vaultx_user') || 'null')?.username || '';
    } catch {
      return '';
    }
  })();

  const [wallet, setWallet] = useState({ walletId: '', balanceUsd: 0, transactions: [] });
  const [packages, setPackages] = useState([]);
  const [refAvailUsd, setRefAvailUsd] = useState(0);
  const [phpRate, setPhpRate] = useState(57);
  const [rateLock, setRateLock] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [tab, setTab] = useState('transfer'); // 'transfer' | 'send' | 'receive' | 'withdraw'
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [toRecipient, setToRecipient] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [confirmTransfer, setConfirmTransfer] = useState(null); // { source, packageId, amountUsd, label }
  const [confirmSend, setConfirmSend] = useState(null); // { toRecipient, amountUsd }
  const [payoutMethod, setPayoutMethod] = useState('');
  const [payoutAccounts, setPayoutAccounts] = useState({
    usdtWallet: '',
    gcashNumber: '',
    gotymeAccount: '',
    mayaNumber: '',
  });
  const [minWithdrawUsd, setMinWithdrawUsd] = useState(5);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadData = useCallback(async () => {
    if (!username) return;
    try {
      const [wRes, pRes, rRes, rateRes, acctRes, catRes] = await Promise.all([
        fetch(`/api/packages/vip-wallet/${encodeURIComponent(username)}`).then((r) => r.json()).catch(() => ({})),
        fetch(`/api/packages/my?username=${encodeURIComponent(username)}`).then((r) => r.json()).catch(() => ({})),
        fetch(`/api/referrals/network?username=${encodeURIComponent(username)}`).then((r) => r.json()).catch(() => ({})),
        fetch('/api/packages/live-rate').then((r) => r.json()).catch(() => ({})),
        fetch(`/api/auth/payout-accounts?username=${encodeURIComponent(username)}`).then((r) => r.json()).catch(() => ({})),
        fetch('/api/packages/catalog').then((r) => r.json()).catch(() => ({})),
      ]);
      if (acctRes?.accounts) {
        setPayoutAccounts(acctRes.accounts);
        const firstReady = acctRes.accounts.gcashNumber
          ? 'GCash'
          : acctRes.accounts.gotymeAccount
            ? 'GoTyme'
            : acctRes.accounts.mayaNumber
              ? 'Maya'
              : acctRes.accounts.usdtWallet
                ? 'USDT TRC20'
                : '';
        setPayoutMethod((prev) => prev || firstReady);
      }
      if (catRes?.settings?.minWithdrawUsd !== undefined) {
        setMinWithdrawUsd(Number(catRes.settings.minWithdrawUsd || 5));
      }
      if (wRes?.walletId) setWallet(wRes);
      const pkgList = Array.isArray(pRes?.items) ? pRes.items : Array.isArray(pRes?.packages) ? pRes.packages : [];
      setPackages(pkgList.filter((p) => p.status === 'active'));
      const refVal = Number(
        rRes?.withdrawableReferralUsd ??
        rRes?.stats?.withdrawableReferralUsd ??
        rRes?.summary?.withdrawableReferralUsd ??
        0
      );
      setRefAvailUsd(refVal);
      if (rateRes?.ratePhp) {
        setPhpRate(Math.max(1, Number(rateRes.ratePhp) - 1));
      }
    } catch {
      // ignore
    }
  }, [username]);

  const lockWithdrawalRate = useCallback(async () => {
    setRateLock((prev) => ({ ...(prev || {}), loading: true }));
    try {
      const res = await fetch('/api/packages/rate-lock', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.lockId) {
        const adjRate = Math.max(1, Number(data.ratePhp) - 1);
        setRateLock({
          lockId: data.lockId,
          ratePhp: adjRate,
          source: data.source || 'CoinGecko USDT/PHP',
          expiresAtMs: new Date(data.expiresAt).getTime(),
          loading: false,
        });
        setPhpRate(adjRate);
      } else {
        setRateLock((prev) => ({ ...(prev || {}), loading: false }));
      }
    } catch {
      setRateLock((prev) => ({ ...(prev || {}), loading: false }));
    }
  }, []);

  useEffect(() => {
    loadData();
    lockWithdrawalRate();
  }, [loadData, lockWithdrawalRate]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleTransferIn = (source, packageId = null, amountUsd = 0, label = 'earnings') => {
    setConfirmTransfer({ source, packageId, amountUsd: Number(amountUsd || 0), label });
  };

  const executeConfirmTransfer = async () => {
    if (!confirmTransfer) return;
    const { source, packageId } = confirmTransfer;
    setConfirmTransfer(null);
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/packages/vip-wallet/transfer-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, source, packageId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to transfer funds.');
        return;
      }
      if (data.wallet) {
        setWallet(data.wallet);
        window.dispatchEvent(new Event('vip-wallet-updated'));
      }
      showToast(data.message || 'Transferred to VIP Wallet.');
      await loadData();
    } catch {
      setError('Network error transferring funds.');
    } finally {
      setBusy(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    setError('');
    setConfirmSend({ toRecipient: toRecipient.trim(), amountUsd: Number(sendAmount) });
  };

  const executeConfirmSend = async () => {
    if (!confirmSend) return;
    const { toRecipient: target, amountUsd: amt } = confirmSend;
    setConfirmSend(null);
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/packages/vip-wallet/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, toRecipient: target, amountUsd: amt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to send funds.');
        return;
      }
      if (data.wallet) {
        setWallet(data.wallet);
        window.dispatchEvent(new Event('vip-wallet-updated'));
      }
      setToRecipient('');
      setSendAmount('');
      showToast(data.message || 'Sent successfully.');
    } catch {
      setError('Network error sending funds.');
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/packages/vip-wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          amountUsd: Number(withdrawAmount),
          payoutMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to submit withdrawal.');
        return;
      }
      if (data.wallet) {
        setWallet(data.wallet);
        window.dispatchEvent(new Event('vip-wallet-updated'));
      }
      setWithdrawAmount('');
      showToast(data.message || 'Withdrawal submitted for Admin approval.');
    } catch {
      setError('Network error submitting withdrawal.');
    } finally {
      setBusy(false);
    }
  };

  const handleScanQrPrompt = () => {
    const scanned = window.prompt('Paste or scan VIP Wallet QR code (e.g. VIP-USERNAME):');
    if (scanned && scanned.trim()) {
      setToRecipient(scanned.trim());
    }
  };

  const copyWalletId = () => {
    navigator.clipboard?.writeText(wallet.walletId || `VIP-${String(username || '').toUpperCase()}`);
    showToast(`Copied ${wallet.walletId || `VIP-${String(username || '').toUpperCase()}`}`);
  };

  const activeRatePhp = Number(rateLock?.ratePhp || phpRate || 57);
  const lockRemainingSec = rateLock?.expiresAtMs
    ? Math.max(0, Math.ceil((rateLock.expiresAtMs - nowMs) / 1000))
    : 0;
  const isRateExpired = Boolean(rateLock && !rateLock.loading && lockRemainingSec <= 0);
  const lockMin = String(Math.floor(lockRemainingSec / 60)).padStart(2, '0');
  const lockSec = String(lockRemainingSec % 60).padStart(2, '0');
  const wdGrossPhp = Number(withdrawAmount || 0) * activeRatePhp;
  const wdNetPhp = Math.max(0, wdGrossPhp - wdGrossPhp * 0.10 - 5);
  const displayWalletId = wallet.walletId || username || 'wallet';
  const isSendOverBalance = Number(sendAmount || 0) > Number(wallet.balanceUsd || 0);
  const isSendBelowMin = sendAmount !== '' && Number(sendAmount || 0) < 10;
  const isWithdrawOverBalance = Number(withdrawAmount || 0) > Number(wallet.balanceUsd || 0);
  const isWithdrawBelowMin = withdrawAmount !== '' && Number(withdrawAmount || 0) < minWithdrawUsd;
  const configuredMethods = [
    { value: 'USDT TRC20', label: 'USDT (TRC20)', configured: Boolean(payoutAccounts.usdtWallet) },
    { value: 'GCash', label: 'GCash', configured: Boolean(payoutAccounts.gcashNumber) },
    { value: 'GoTyme', label: 'GoTyme Bank', configured: Boolean(payoutAccounts.gotymeAccount) },
    { value: 'Maya', label: 'Maya', configured: Boolean(payoutAccounts.mayaNumber) },
  ];
  const hasConfiguredMethod = configuredMethods.some((m) => m.configured);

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

      {/* Sleek Hero Card + Action Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          alignItems: 'stretch',
        }}
      >
        {/* Virtual VIP Wallet Card */}
        <div
          style={{
            padding: 24,
            borderRadius: 20,
            background: 'radial-gradient(circle at top right, rgba(212, 175, 55, 0.16), rgba(17, 20, 17, 0.96) 65%)',
            border: '1px solid rgba(212, 175, 55, 0.28)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 18,
            boxShadow: '0 14px 36px rgba(0,0,0,0.35)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 800, color: '#d4af37', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              <Sparkles size={13} /> SafiraFX Wallet
            </span>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#c0c6d0', background: 'rgba(192, 198, 208, 0.12)', border: '1px solid rgba(192, 198, 208, 0.3)', padding: '3px 10px', borderRadius: 999 }}>
              Active
            </span>
          </div>

          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--vx-text-muted)' }}>Available Balance</div>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#fff', letterSpacing: '-0.02em', lineHeight: 1.1, marginTop: 4 }}>
              ${Number(wallet.balanceUsd || 0).toFixed(2)}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--vx-text-muted)' }}>
              ID: <strong style={{ color: '#fff', letterSpacing: '0.04em' }}>{displayWalletId}</strong>
            </div>
            <button
              type="button"
              onClick={copyWalletId}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 10px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Copy size={12} /> Copy
            </button>
          </div>
        </div>

        {/* 2x2 Action Tiles */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10,
          }}
        >
          {[
            { id: 'transfer', label: 'Transfer Earnings', sub: 'Package & Referral', icon: ArrowDownLeft },
            { id: 'send', label: 'Send Funds', sub: 'P2P Instant Transfer', icon: Send },
            { id: 'receive', label: 'Receive QR', sub: 'Show Wallet QR', icon: QrCode },
            { id: 'withdraw', label: 'Withdraw', sub: 'Cashout to Bank/Wallet', icon: ArrowUpRight },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTab(t.id); setError(''); }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  padding: '16px',
                  borderRadius: 16,
                  border: active ? '1px solid #d4af37' : '1px solid rgba(255,255,255,0.08)',
                  background: active ? 'rgba(212, 175, 55, 0.12)' : 'rgba(255,255,255,0.025)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: active ? '#d4af37' : 'rgba(255,255,255,0.06)',
                    color: active ? '#090d08' : '#d4af37',
                  }}
                >
                  <Icon size={17} />
                </div>
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#fff' }}>{t.label}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)', marginTop: 2 }}>{t.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Panel */}
      <div className="vx-glass-card" style={{ padding: 22, borderRadius: 18 }}>
        {tab === 'transfer' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Section 1: Referral Network Earnings */}
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#d4af37', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
                Referral Network Earnings
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '16px 18px', borderRadius: 14, background: 'linear-gradient(135deg, rgba(212, 175, 55,0.08), rgba(255,255,255,0.02))', border: '1px solid rgba(212, 175, 55,0.22)' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#fff' }}>Referral Network Bonus</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--vx-text-muted)', marginTop: 3 }}>
                    Available: <strong style={{ color: '#d4af37', fontSize: '0.9rem' }}>${refAvailUsd.toFixed(2)}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="vx-btn-primary"
                  disabled={busy || refAvailUsd <= 0}
                  onClick={() => handleTransferIn('referral', null, refAvailUsd, 'Referral Network Bonus')}
                  style={{ width: 'auto', padding: '0 20px', height: 38, fontSize: '0.8rem', flexShrink: 0 }}
                >
                  Transfer
                </button>
              </div>
            </div>

            {/* Section 2: Active Package Profits */}
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--vx-text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
                Active Package Profits ({packages.length})
              </div>
              {packages.length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: 'var(--vx-text-muted)', padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--vx-border)' }}>
                  No active packages found.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                  {packages.map((p) => {
                    const prof = Number(p.availableProfitUsd || 0);
                    return (
                      <div key={p.uid || p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 14, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.packageName}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)' }}>{p.uid || p.id}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--vx-text-muted)', marginTop: 4 }}>
                            Profit: <strong style={{ color: '#d4af37' }}>${prof.toFixed(2)}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="vx-btn-primary"
                          disabled={busy || prof <= 0}
                          onClick={() => handleTransferIn('package', p.uid || p.id, prof, p.packageName)}
                          style={{ width: 'auto', padding: '0 16px', height: 36, fontSize: '0.78rem', flexShrink: 0 }}
                        >
                          Transfer
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'send' && (
          <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 460 }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>Send to Another VIP Wallet</h3>
            <div className="vx-field">
              <label className="vx-label" htmlFor="vwRecipient">Recipient Username or VIP Wallet ID</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="vwRecipient"
                  type="text"
                  className="vx-input no-icon"
                  placeholder="e.g. VIP-JUAN or juan"
                  value={toRecipient}
                  onChange={(e) => setToRecipient(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="vx-btn-ghost"
                  onClick={handleScanQrPrompt}
                  title="Scan QR"
                  style={{ width: 'auto', padding: '0 14px', flexShrink: 0 }}
                >
                  <ScanLine size={16} />
                </button>
              </div>
            </div>
            <div className="vx-field">
              <label className="vx-label" htmlFor="vwSendAmt">
                Amount (USD) <span className="vx-label-optional">Min $10.00</span>
              </label>
              <input
                id="vwSendAmt"
                type="number"
                step="0.01"
                min="10"
                className="vx-input no-icon"
                placeholder="10.00"
                value={sendAmount}
                onChange={(e) => setSendAmount(e.target.value)}
                style={(isSendOverBalance || isSendBelowMin) ? { borderColor: '#d4af37', color: '#d4af37' } : undefined}
                required
              />
              {isSendOverBalance && (
                <div style={{ fontSize: '0.73rem', color: '#d4af37', marginTop: 4, fontWeight: 600 }}>
                  Amount exceeds your VIP Wallet balance (${Number(wallet.balanceUsd || 0).toFixed(2)}).
                </div>
              )}
              {isSendBelowMin && !isSendOverBalance && (
                <div style={{ fontSize: '0.73rem', color: '#d4af37', marginTop: 4, fontWeight: 600 }}>
                  Minimum send amount is $10.00.
                </div>
              )}
            </div>
            <button type="submit" className="vx-btn-primary" disabled={busy || isSendOverBalance || isSendBelowMin} style={{ width: 'auto', alignSelf: 'flex-start', padding: '0 24px' }}>
              {busy ? 'Sending...' : 'Send Funds'}
            </button>
          </form>
        )}

        {tab === 'receive' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '12px 0' }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>Receive via VIP Wallet QR</h3>
            <div style={{ padding: 16, background: '#fff', borderRadius: 18, boxShadow: '0 10px 30px rgba(0,0,0,0.4)' }}>
              <QRCodeSVG value={displayWalletId} size={172} />
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#fff', letterSpacing: '0.04em' }}>{displayWalletId}</div>
            <button type="button" className="vx-btn-ghost" onClick={copyWalletId} style={{ width: 'auto', padding: '0 18px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Copy size={14} /> Copy Wallet ID
            </button>
          </div>
        )}

        {tab === 'withdraw' && (
          <form onSubmit={handleWithdraw} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 460 }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>Withdraw from VIP Wallet</h3>
            {!hasConfiguredMethod && (
              <div className="vx-alert is-error" style={{ margin: 0 }}>
                <span>No withdrawal receiving account configured yet. Please configure USDT TRC20, GCash, GoTyme, or Maya in Security &amp; Settings first.</span>
              </div>
            )}
            <div className="vx-field">
              <label className="vx-label" htmlFor="vwMethod">Payout Method</label>
              <select
                id="vwMethod"
                className="vx-input no-icon"
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value)}
                disabled={!hasConfiguredMethod}
              >
                {!hasConfiguredMethod && <option value="">No configured method</option>}
                {configuredMethods.map((m) => (
                  <option key={m.value} value={m.value} disabled={!m.configured}>
                    {m.label}{m.configured ? '' : ' (Not Configured)'}
                  </option>
                ))}
              </select>
            </div>
            <div className="vx-field">
              <label className="vx-label" htmlFor="vwWdAmt">
                Amount (USD) <span className="vx-label-optional">Min ${minWithdrawUsd.toFixed(2)}</span>
              </label>
              <input
                id="vwWdAmt"
                type="number"
                step="0.01"
                min={minWithdrawUsd}
                className="vx-input no-icon"
                placeholder={minWithdrawUsd.toFixed(2)}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                style={(isWithdrawOverBalance || isWithdrawBelowMin) ? { borderColor: '#d4af37', color: '#d4af37' } : undefined}
                required
              />
              {isWithdrawOverBalance && (
                <div style={{ fontSize: '0.73rem', color: '#d4af37', marginTop: 4, fontWeight: 600 }}>
                  Amount exceeds your VIP Wallet balance (${Number(wallet.balanceUsd || 0).toFixed(2)}).
                </div>
              )}
              {isWithdrawBelowMin && !isWithdrawOverBalance && (
                <div style={{ fontSize: '0.73rem', color: '#d4af37', marginTop: 4, fontWeight: 600 }}>
                  Minimum withdrawal is ${minWithdrawUsd.toFixed(2)}.
                </div>
              )}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 10,
                background: isRateExpired ? 'rgba(212, 175, 55,0.08)' : 'rgba(212, 175, 55,0.06)',
                border: `1px solid ${isRateExpired ? 'rgba(212, 175, 55,0.35)' : 'rgba(212, 175, 55,0.22)'}`,
                fontSize: '0.76rem',
              }}
            >
              <div>
                <strong style={{ color: '#d4af37' }}>1 USDT = ₱{activeRatePhp.toFixed(2)}</strong>{' '}
                <span style={{ color: 'var(--vx-text-muted)' }}>({rateLock?.source || 'CoinGecko USDT/PHP'})</span>
              </div>
              {isRateExpired ? (
                <button
                  type="button"
                  onClick={lockWithdrawalRate}
                  style={{
                    background: 'rgba(212, 175, 55,0.15)',
                    border: '1px solid rgba(212, 175, 55,0.4)',
                    color: '#d4af37',
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Rate Expired • Lock New 5m Rate
                </button>
              ) : (
                <span style={{ color: '#d4af37', fontWeight: 700 }}>
                  {rateLock?.loading ? 'Locking...' : `Locked ${lockMin}:${lockSec}`}
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--vx-gold)', fontWeight: 600 }}>
              Deductions: −10% Admin Fee − ₱5.00 Withdrawal Fee
              {Number(withdrawAmount || 0) > 0 && ` • Est. Net: ₱${wdNetPhp.toFixed(2)}`}
            </div>
            <button type="submit" className="vx-btn-primary" disabled={busy || !hasConfiguredMethod || !payoutMethod || isWithdrawOverBalance || isWithdrawBelowMin || isRateExpired} style={{ width: 'auto', alignSelf: 'flex-start', padding: '0 24px' }}>
              {busy ? 'Submitting...' : 'Request Withdrawal'}
            </button>
          </form>
        )}
      </div>

      {/* Transaction History */}
      <div className="vx-glass-card" style={{ padding: 22, borderRadius: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Wallet size={16} style={{ color: '#d4af37' }} />
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>VIP Wallet Transactions</h3>
        </div>
        {wallet.transactions.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: 'var(--vx-text-muted)' }}>No VIP Wallet transactions yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {wallet.transactions.map((tx) => (
              <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--vx-border)' }}>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#fff' }}>{tx.note}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)', marginTop: 2 }}>{new Date(tx.createdAt).toLocaleString()}</div>
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: tx.type === 'send' || tx.type === 'withdraw' ? '#d4af37' : '#c0c6d0' }}>
                  {tx.type === 'send' || tx.type === 'withdraw' ? '-' : '+'}${Number(tx.amountUsd || 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Modern In-App Send Confirmation Modal */}
      {confirmSend && (
        <div className="vx-modal-backdrop" role="dialog" aria-modal="true" style={{ zIndex: 1200 }}>
          <div className="vx-glass-card" style={{ maxWidth: 400, width: '92%', padding: 24, borderRadius: 20, border: '1px solid rgba(212, 175, 55,0.3)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#d4af37', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Confirm P2P Send
            </div>
            <h3 style={{ margin: '6px 0 8px', fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
              Send ${Number(confirmSend.amountUsd || 0).toFixed(2)}?
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: '0.82rem', color: 'var(--vx-text-muted)', lineHeight: 1.45 }}>
              Send <strong style={{ color: '#fff' }}>${Number(confirmSend.amountUsd || 0).toFixed(2)}</strong> from your VIP Wallet to{' '}
              <strong style={{ color: '#d4af37' }}>{confirmSend.toRecipient}</strong>. This transfer is instant and cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="vx-btn-ghost"
                onClick={() => setConfirmSend(null)}
                style={{ width: 'auto', padding: '0 16px', height: 38 }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="vx-btn-primary"
                onClick={executeConfirmSend}
                style={{ width: 'auto', padding: '0 20px', height: 38 }}
              >
                Confirm Send
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modern In-App Transfer Confirmation Modal */}
      {confirmTransfer && (
        <div className="vx-modal-backdrop" role="dialog" aria-modal="true" style={{ zIndex: 1200 }}>
          <div className="vx-glass-card" style={{ maxWidth: 400, width: '92%', padding: 24, borderRadius: 20, border: '1px solid rgba(212, 175, 55,0.3)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#d4af37', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Confirm VIP Wallet Transfer
            </div>
            <h3 style={{ margin: '6px 0 8px', fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
              Transfer ${confirmTransfer.amountUsd.toFixed(2)}?
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: '0.82rem', color: 'var(--vx-text-muted)', lineHeight: 1.45 }}>
              Move <strong style={{ color: '#fff' }}>${confirmTransfer.amountUsd.toFixed(2)}</strong> from{' '}
              <strong style={{ color: '#d4af37' }}>{confirmTransfer.label}</strong> into your SafiraFX Wallet.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="vx-btn-ghost"
                onClick={() => setConfirmTransfer(null)}
                style={{ width: 'auto', padding: '0 16px', height: 38 }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="vx-btn-primary"
                onClick={executeConfirmTransfer}
                style={{ width: 'auto', padding: '0 20px', height: 38 }}
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
