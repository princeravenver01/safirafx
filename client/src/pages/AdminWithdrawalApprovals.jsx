import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Copy, Image as ImageIcon, Upload, Wallet, X, XCircle } from 'lucide-react';

const CATEGORY_META = {
  payouts_daily: {
    title: 'Daily Rewards Withdrawals',
    badge: 'MONDAYS ONLY • AFTER MIN. DAYS • CREDITED WITHIN 24 HRS • LESS 5% • MIN $100',
    desc: 'Daily package earnings are only withdrawable after the package Min. Days Until Withdrawal, on Mondays (PH time), credited within 24 hours (less 5% fee, min $100).',
  },
  payouts_introducing: {
    title: 'Introducing Bonus Withdrawals',
    badge: 'LEVEL 1 DIRECT (5%) • CREDITED FOLLOWING DAY • LESS 5% • MIN $100',
    desc: 'Direct Referral (5% Introducing Bonus) withdrawals can be requested within 24 hours and are always credited the following day (less 5% fee, min $100).',
  },
  payouts_indirect: {
    title: 'Indirect Bonus Withdrawals',
    badge: 'LEVELS 2–4 INDIRECT (3% / 1% / 1%) • LESS 5% • MIN $100',
    desc: 'Indirect Referral withdrawals (Level 2: 3%, Level 3: 1%, Level 4: 1%) — less 5% fee, minimum $100 withdrawal.',
  },
  payouts: {
    title: 'All Withdrawal Requests',
    badge: 'WITHDRAWAL QUEUE • LESS 5% • MIN $100',
    desc: 'Review and approve member withdrawal requests across all categories (less 5% withdrawal fee, $100 minimum).',
  },
};

export default function AdminWithdrawalApprovals({ category = 'payouts' }) {
  const catMeta = CATEGORY_META[category] || CATEGORY_META.payouts;
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('pending_approval'); // 'pending_approval' | 'completed' | 'rejected' | 'all'
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState('');

  // Optional receipt upload modal when approving
  const [approveModal, setApproveModal] = useState(null);
  const [receiptImage, setReceiptImage] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [referenceNote, setReferenceNote] = useState('');

  // Receipt preview modal
  const [viewReceipt, setViewReceipt] = useState(null);
  const [disbursementMode, setDisbursementMode] = useState('ttpay');

  // Direct TTpay Merchant Wallet Withdrawal
  const [ttpayWallet, setTtpayWallet] = useState({ balancePhp: null, frozenPhp: null, error: '' });
  const [liveFunds, setLiveFunds] = useState({ currentUsd: 0, currentPhp: 0 });
  const [directPayouts, setDirectPayouts] = useState([]);
  const [directForm, setDirectForm] = useState({
    channel: 'GCash',
    accountName: '',
    accountNumber: '',
    amountPhp: '',
    note: '',
  });
  const [directBusy, setDirectBusy] = useState(false);
  const [directFeedback, setDirectFeedback] = useState({ type: '', text: '' });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      showToast(`Copied "${text}" to clipboard.`);
    } catch {
      showToast('Unable to copy automatically.');
    }
  };

  const loadWithdrawals = useCallback(async () => {
    try {
      const [res, fundsRes] = await Promise.all([
        fetch('/api/packages/admin/withdrawals?status=all'),
        fetch('/api/packages/admin/autosweep-report?range=today'),
      ]);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
      if (fundsRes.ok) {
        const fData = await fundsRes.json();
        if (fData?.liveFunds) setLiveFunds(fData.liveFunds);
      }
    } catch (err) {
      console.error('Failed to load withdrawals:', err);
    }
  }, []);

  const loadDirectPayouts = useCallback(async () => {
    try {
      const res = await fetch(`/api/packages/admin/ttpay-direct-payouts?_t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) setTtpayWallet(data.wallet);
        if (Array.isArray(data.items)) setDirectPayouts(data.items);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadWithdrawals();
    loadDirectPayouts();
  }, [loadWithdrawals, loadDirectPayouts]);

  const handleDirectPayout = async (e) => {
    e.preventDefault();
    setDirectFeedback({ type: '', text: '' });
    setDirectBusy(true);
    try {
      const res = await fetch('/api/packages/admin/ttpay-direct-payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(directForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setDirectFeedback({ type: 'error', text: data.message || 'Direct withdrawal failed.' });
        return;
      }
      setDirectFeedback({ type: 'ok', text: data.message || 'Direct withdrawal dispatched via TTpay.' });
      setDirectForm((prev) => ({ ...prev, amountPhp: '', note: '' }));
      await loadDirectPayouts();
    } catch {
      setDirectFeedback({ type: 'error', text: 'Network error dispatching direct withdrawal.' });
    } finally {
      setDirectBusy(false);
    }
  };

  const counts = useMemo(() => {
    return {
      pending_approval: items.filter((i) => (i.status || 'completed') === 'pending_approval').length,
      completed: items.filter((i) => (i.status || 'completed') === 'completed').length,
      rejected: items.filter((i) => i.status === 'rejected').length,
      all: items.length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => (i.status || 'completed') === filter);
  }, [items, filter]);

  const openApproveModal = (w) => {
    setApproveModal(w);
    setReceiptImage('');
    setReceiptFileName('');
    setReferenceNote('');
    const methodUpper = String(w?.payoutMethod || '').toUpperCase();
    const isCrypto = methodUpper.includes('CRYPTO') || methodUpper.includes('USDT') || methodUpper.includes('TRC20');
    const belowTtpayMin = Number(w?.netPhp || 0) > 0 && Number(w?.netPhp || 0) < 100;
    setDisbursementMode(isCrypto || belowTtpayMin ? 'manual' : 'ttpay');
  };

  const handleReceiptUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file (PNG/JPG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Receipt image must be under 5MB.');
      return;
    }
    setReceiptFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setReceiptImage(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!approveModal) return;
    const id = approveModal.id;
    setBusyId(id);
    try {
      const res = await fetch(`/api/packages/admin/withdrawals/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiptImage: receiptImage || null,
          referenceNote: referenceNote.trim(),
          disbursementMode,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setApproveModal(null);
        showToast(data.message || 'Withdrawal approved.');
        await loadWithdrawals();
      } else {
        setApproveModal(null);
        showToast(data.message || 'Unable to approve withdrawal.');
        await loadWithdrawals();
      }
    } finally {
      setBusyId('');
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt(
      'Enter rejection reason (optional):',
      'Invalid destination or verification required'
    );
    if (reason === null) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/packages/admin/withdrawals/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Withdrawal rejected and funds restored.');
        await loadWithdrawals();
      }
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="vx-ov-page">
      <div className="vx-panel" style={{ marginBottom: 16, padding: '18px 22px' }}>
        <div style={{ fontSize: '0.72rem', letterSpacing: '0.1em', color: 'var(--vx-gold)', fontWeight: 700, marginBottom: 4 }}>
          {catMeta.badge}
        </div>
        <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>{catMeta.title}</h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--vx-text-muted)', margin: 0 }}>{catMeta.desc}</p>
      </div>
      {toast && (
        <div className="vx-alert is-info" role="status">
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{toast}</span>
        </div>
      )}

      <section className="vx-ov-hero">
        <div>
          <div className="vx-active-eyebrow">
            <Wallet size={13} /> Payout Governance
          </div>
          <h1>
            Withdrawal <span>Approvals</span>
          </h1>
          <p>
            Review and approve member USDT (TRC20) and GCash withdrawal requests. Attach an
            optional payout receipt so the investor can view proof of payment.
          </p>
        </div>

        <div className="vx-cat-pills" role="tablist" aria-label="Filter Withdrawals">
          {[
            { id: 'pending_approval', label: `Pending (${counts.pending_approval})` },
            { id: 'completed', label: `Approved (${counts.completed})` },
            { id: 'rejected', label: `Rejected (${counts.rejected})` },
            { id: 'all', label: `All (${counts.all})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`vx-cat-pill ${filter === t.id ? 'is-active' : ''}`}
              onClick={() => setFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Internal Fee & Payout Audit Summary */}
      {(() => {
        const approvedList = items.filter((w) => w.status === 'approved' || w.status === 'completed');
        const totalGrossUsd = approvedList.reduce((s, w) => s + Number(w.amountUsd || 0), 0);
        const totalAdminFeeUsd = approvedList.reduce(
          (s, w) => s + Number(w.adminFeeUsd ?? Number(w.amountUsd || 0) * 0.05),
          0
        );
        const totalTxFeePhp = approvedList.reduce((s, w) => s + Number(w.txFeePhp ?? 50), 0);
        const totalNetUsd = approvedList.reduce((s, w) => s + Number(w.netAmountUsd || 0), 0);
        const totalNetPhp = approvedList.reduce((s, w) => s + Number(w.netPhp || 0), 0);
        const jdpayCount = approvedList.filter((w) => w.ttpayDisbursement?.tradeNo || w.disbursementMode === 'ttpay').length;
        const manualCount = approvedList.length - jdpayCount;

        return (
          <section className="vx-glass-card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#d4af37' }}>
                  Internal Fee &amp; Payout Audit (JDPay Instant + Manual)
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)' }}>
                  Tracks -₱50 transaction fee. Internal only — hidden from members.
                </div>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)' }}>
                {jdpayCount} Instant • {manualCount} Manual
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--vx-border)' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>Gross Withdrawn</div>
                <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#fff' }}>${totalGrossUsd.toFixed(2)}</div>
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--vx-border)' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>₱50 Transaction Fee</div>
                <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#fde047' }}>₱{totalTxFeePhp.toFixed(2)}</div>
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(212, 175, 55,0.08)', border: '1px solid rgba(212, 175, 55,0.28)' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--vx-text-muted)' }}>Net Disbursed</div>
                <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#d4af37' }}>
                  ${totalNetUsd.toFixed(2)} <small style={{ fontSize: '0.7rem' }}>(₱{totalNetPhp.toFixed(2)})</small>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      <section className="vx-vault-ledger" aria-label="Withdrawal Requests">
        {filteredItems.length === 0 ? (
          <div
            style={{
              padding: '22px 16px',
              borderRadius: 12,
              textAlign: 'center',
              border: '1px dashed var(--vx-border-strong)',
              color: 'var(--vx-text-muted)',
              fontSize: '0.84rem',
            }}
          >
            No withdrawal requests in this category.
          </div>
        ) : (
          <div className="vx-ledger-table">
            <div className="vx-ledger-row is-header">
              <span>Withdrawal ID</span>
              <span>Member</span>
              <span>Source</span>
              <span>Amount</span>
              <span>Channel &amp; Account</span>
              <span>Status / Action</span>
            </div>

            {filteredItems.map((w) => {
              const st = w.status || 'completed';
              return (
                <div key={w.id} className="vx-ledger-row">
                  <div>
                    <strong>{w.id}</strong>
                    <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)' }}>
                      {new Date(w.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <strong>@{w.username}</strong>
                  <span>
                    {w.packageName} ({w.packageUid})
                  </span>
                  <div>
                    <strong style={{ color: 'var(--vx-gold)' }}>${Number(w.amountUsd).toFixed(2)}</strong>
                    {w.netPhp !== undefined && w.netPhp !== null && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)' }}>
                        Net ₱{Number(w.netPhp).toLocaleString()}
                        {w.netUsd != null ? ` ($${Number(w.netUsd).toFixed(2)})` : ''} • −{w.feePct || 5}% − ₱{w.feePhp || 50} fee
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--vx-text-secondary)' }}>
                    {(() => {
                      const rawAcct = String(w.payoutAccount || w.destination || '').trim();
                      const match = rawAcct.match(/^(.+?)\s*\((.+)\)$/);
                      const acctNum = match ? match[1].trim() : rawAcct;
                      const acctName = match ? match[2].trim() : '';
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              alignSelf: 'flex-start',
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              color: '#d4af37',
                              background: 'rgba(212, 175, 55, 0.1)',
                              border: '1px solid rgba(212, 175, 55, 0.28)',
                              padding: '2px 8px',
                              borderRadius: 999,
                            }}
                          >
                            {w.payoutMethod}
                          </span>
                          {acctNum && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontSize: '0.78rem', fontFamily: 'ui-monospace, monospace', fontWeight: 700, color: '#fff' }}>
                                {acctNum}
                              </span>
                              <button
                                type="button"
                                className="vx-icon-action"
                                style={{ width: 22, height: 22, flexShrink: 0 }}
                                onClick={() => handleCopy(acctNum)}
                                title="Copy account number"
                                aria-label="Copy account number"
                              >
                                <Copy size={11} />
                              </button>
                            </div>
                          )}
                          {acctName && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--vx-text-muted)', wordBreak: 'normal' }}>
                              {acctName}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                    {st === 'pending_approval' && w.lastDisbursementError && (
                      <div style={{ fontSize: '0.7rem', color: '#d4af37', marginTop: 4 }}>
                        ⚠ {w.lastDisbursementError}
                      </div>
                    )}
                    {w.ttpayDisbursement?.tradeNo && (
                      <div style={{ fontSize: '0.68rem', color: 'var(--vx-success)', marginTop: 3 }}>
                        TTpay Trade: {w.ttpayDisbursement.tradeNo}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    {st === 'pending_approval' ? (
                      <>
                        <button
                          type="button"
                          className="vx-btn-primary"
                          style={{ height: 32, width: 'auto', padding: '0 12px', fontSize: '0.75rem' }}
                          disabled={busyId === w.id}
                          onClick={() => openApproveModal(w)}
                        >
                          <CheckCircle2 size={13} /> Approve
                        </button>
                        <button
                          type="button"
                          className="vx-btn-ghost"
                          style={{
                            height: 32,
                            padding: '0 10px',
                            fontSize: '0.75rem',
                            borderColor: 'rgba(212, 175, 55,0.4)',
                            color: '#d4af37',
                          }}
                          disabled={busyId === w.id}
                          onClick={() => handleReject(w.id)}
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      </>
                    ) : st === 'completed' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            color: 'var(--vx-success)',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <CheckCircle2 size={13} /> Approved (1000/1000)
                        </span>
                        {w.receiptImage && (
                          <button
                            type="button"
                            className="vx-btn-ghost"
                            style={{ height: 28, padding: '0 8px', fontSize: '0.72rem' }}
                            onClick={() => setViewReceipt(w)}
                          >
                            <ImageIcon size={12} /> Receipt
                          </button>
                        )}
                      </div>
                    ) : (
                      <span
                        style={{
                          color: '#d4af37',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Clock size={13} /> Rejected
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Approve + Optional Receipt Modal */}
      {approveModal && (
        <div
          className="vx-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Approve Withdrawal"
        >
          <div className="vx-modal-card" style={{ maxWidth: 460, gridTemplateColumns: '1fr', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div className="vx-active-eyebrow" style={{ marginBottom: 0 }}>
                <CheckCircle2 size={14} /> Approve Withdrawal
              </div>
              <button
                type="button"
                className="vx-icon-action"
                onClick={() => setApproveModal(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'rgba(14, 22, 36, 0.85)',
                border: '1px solid rgba(226, 193, 133, 0.22)',
                marginBottom: 14,
                fontSize: '0.78rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--vx-text-muted)' }}>Member</span>
                <strong>@{approveModal.username}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--vx-text-muted)' }}>Amount</span>
                <strong style={{ color: 'var(--vx-gold)' }}>${Number(approveModal.amountUsd).toFixed(2)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span style={{ color: 'var(--vx-text-muted)' }}>{approveModal.payoutMethod}</span>
                <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '0.73rem', wordBreak: 'break-all' }}>
                  {approveModal.payoutAccount}
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmApprove} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(() => {
                const methodUpper = String(approveModal.payoutMethod || '').toUpperCase();
                const isCrypto = methodUpper.includes('CRYPTO') || methodUpper.includes('USDT') || methodUpper.includes('TRC20');
                return (
                  <div className="vx-field">
                    <span className="vx-label">Disbursement Method</span>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <button
                        type="button"
                        disabled={isCrypto}
                        className={`vx-channel-tab ${disbursementMode === 'ttpay' ? 'is-active' : ''}`}
                        onClick={() => setDisbursementMode('ttpay')}
                        style={{
                          padding: '10px 8px',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          opacity: isCrypto ? 0.45 : 1,
                        }}
                      >
                        Disburse using JDPay
                        <div style={{ fontSize: '0.66rem', fontWeight: 600, opacity: 0.85, marginTop: 2 }}>
                          Live Funds: ${liveFunds.currentUsd.toFixed(2)} (₱{liveFunds.currentPhp.toFixed(2)})
                        </div>
                      </button>
                      <button
                        type="button"
                        className={`vx-channel-tab ${disbursementMode === 'manual' ? 'is-active' : ''}`}
                        onClick={() => setDisbursementMode('manual')}
                        style={{ padding: '10px 8px', fontSize: '0.76rem', fontWeight: 700 }}
                      >
                        Disburse Manually
                      </button>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--vx-text-muted)', marginTop: 4 }}>
                      {disbursementMode === 'ttpay'
                        ? `Auto-withdraws ₱${Number(approveModal.netPhp || 0).toLocaleString()} (-5% admin fee -₱50 tx fee, ₱5 JDPay fee included) to ${approveModal.payoutAccount}.`
                        : 'Marks withdrawal status as approved manually without calling JDPay.'}
                    </div>
                  </div>
                );
              })()}

              <div className="vx-field">
                <label className="vx-label" htmlFor="wdRefNote">
                  Reference / TXID <span className="vx-label-optional">Optional</span>
                </label>
                <input
                  id="wdRefNote"
                  type="text"
                  className="vx-input no-icon"
                  placeholder="Optional payout reference or TXID"
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                />
              </div>

              <div className="vx-field">
                <span className="vx-label">
                  Payout Receipt Photo <span className="vx-label-optional">Optional</span>
                </span>
                <label className="vx-upload-box" style={{ cursor: 'pointer' }}>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleReceiptUpload}
                  />
                  <div className="vx-upload-left">
                    <Upload size={16} color="var(--vx-gold)" />
                    <span className="vx-upload-text">
                      {receiptFileName || 'Upload receipt screenshot (Optional)'}
                    </span>
                  </div>
                </label>
                {receiptImage && (
                  <div style={{ marginTop: 8, textAlign: 'center' }}>
                    <img
                      src={receiptImage}
                      alt="Receipt preview"
                      style={{ maxHeight: 140, borderRadius: 10, objectFit: 'contain' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="vx-btn-ghost"
                  style={{ height: 38 }}
                  onClick={() => setApproveModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="vx-btn-primary"
                  style={{ width: 'auto', padding: '0 18px', height: 38 }}
                  disabled={busyId === approveModal.id}
                >
                  {busyId === approveModal.id ? 'Approving...' : 'Confirm & Approve'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {viewReceipt && (
        <div
          className="vx-modal-backdrop"
          onClick={() => setViewReceipt(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="vx-modal-card"
            style={{ maxWidth: 460, gridTemplateColumns: '1fr', padding: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vx-modal-head">
              <h3>
                Payout Receipt <span style={{ color: 'var(--vx-gold)' }}>{viewReceipt.id}</span>
              </h3>
              <button type="button" className="vx-icon-action" onClick={() => setViewReceipt(null)}>
                <X size={16} />
              </button>
            </div>
            {viewReceipt.referenceNote && (
              <div style={{ fontSize: '0.78rem', color: 'var(--vx-text-muted)', marginBottom: 10 }}>
                Ref: <strong style={{ color: 'var(--vx-gold)' }}>{viewReceipt.referenceNote}</strong>
              </div>
            )}
            <img
              src={viewReceipt.receiptImage}
              alt={`Receipt ${viewReceipt.id}`}
              style={{ width: '100%', maxHeight: 420, objectFit: 'contain', borderRadius: 12 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
