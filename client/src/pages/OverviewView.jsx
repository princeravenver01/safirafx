import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ArrowRight, Eye, EyeOff, Layers, Wallet, Users, ChartNoAxesCombined, History, RefreshCw } from 'lucide-react';

const agents = [
  ['pilot', 'Pilot Executioner'], ['market', 'Market Operative'], ['liquidity', 'Liquidity Verifier'],
  ['master', 'Master Strategist'], ['risk', 'Risk Manager'],
];
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function OverviewView({ user, onNavigateTab }) {
  const [data, setData] = useState({});
  const [revision, refresh] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [agent, selectAgent] = useState(0);
  const username = user?.username;
  useEffect(() => {
    if (!username) return;
    const controller = new AbortController();
    const name = encodeURIComponent(username);
    const endpoints = {
      wallet: 'packages/vip-wallet/' + name,
      plans: 'packages/my?username=' + name,
      payouts: 'packages/withdrawals?username=' + name,
      network: 'referrals/network?username=' + name,
    };
    setData({});
    Object.entries(endpoints).forEach(async ([key, path]) => {
      let value;
      try {
        const response = await fetch('/api/' + path, { signal: controller.signal });
        value = response.ok ? await response.json() : null;
      } catch { value = null; }
      if (!controller.signal.aborted) setData(prev => ({ ...prev, [key]: value }));
    });
    return () => controller.abort();
  }, [username, revision]);

  const { wallet, plans, payouts, network } = data;
  const active = plans?.items?.filter(p => p.status === 'active');
  const sum = key => active?.reduce((total, p) => total + Number(p[key] ?? 0), 0);
  const capital = sum('amountUsd');
  const balance = wallet?.balanceUsd;
  const money = n => hidden ? '••••' : n == null ? '—' : usd.format(n);
  const portfolio = money(balance != null && capital != null ? Number(balance) + capital : null);
  const history = [...(payouts?.items || [])].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  const [id, title] = agents[agent];
  const stats = [
    [ChartNoAxesCombined, 'Profit earned', sum('totalEarnedUsd'), 'packages'],
    [Wallet, 'Available profit', sum('availableProfitUsd'), 'withdrawals'],
    [Users, 'Referral earnings', network?.totalBonusUsd, 'referrals'],
    [ArrowUpRight, 'Referral balance', network?.withdrawableReferralUsd, 'withdrawals'],
  ];

  return <div className="mg-overview">
    <div className="mg-heading">
      <h1>Welcome Back, <span>{user?.firstName || username}</span></h1>
      <div className="mg-date">{new Date().toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' })}</div>
    </div>
    {Object.values(data).includes(null) && <div role="alert">Some account data is unavailable. <button onClick={() => refresh(n => n + 1)}>Retry <RefreshCw size={14}/></button></div>}
    <section className="mg-hero">
      <div className="mg-art" key={id}><img src={id === 'pilot' ? '/pilot/portrait.webp' : '/pilot/' + id + '.webp'} alt={title} /></div>
      <div className="mg-summary">
        <h2>Total Portfolio <button aria-label={hidden ? 'Show amounts' : 'Hide amounts'} onClick={() => setHidden(!hidden)}>{hidden ? <EyeOff size={18}/> : <Eye size={18}/>}</button></h2>
        <strong style={{ '--digits': Math.max(8, portfolio.length) }}>{portfolio}</strong>
        <div className="mg-breakdown">
          <div>Wallet balance<b>{money(balance)}</b></div>
          <div>Active capital<b>{money(capital)}</b></div>
        </div>
        <div className="mg-actions">
          <button className="mg-action" onClick={() => onNavigateTab('withdrawals')}>Withdraw <ArrowUpRight size={18}/></button>
          <button onClick={() => onNavigateTab('packages')}>Subscriptions <ArrowRight size={17}/></button>
        </div>
      </div>
      <div className="mg-agents" role="group" aria-label="Featured agent">
        <span>{title}</span>
        {agents.map(([key, label], i) => <button key={key} aria-label={label} aria-pressed={i === agent} onClick={() => selectAgent(i)}>
          <img src={'/pilot/models/' + key + '.webp'} alt=""/>
        </button>)}
      </div>
    </section>
    <section className="mg-stats" aria-label="Earnings">
      {stats.map(([Icon, label, value, tab]) => <button key={label} onClick={() => onNavigateTab(tab)}>
        <Icon size={20}/><span>{label}</span><b>{money(value)}</b>
      </button>)}
    </section>
    <div className="mg-lower">
      <section className="mg-panel">
        <h2>Subscriptions <button onClick={() => onNavigateTab('packages')}>Manage <ArrowRight size={16}/></button></h2>
        {!active?.length ? <div className="mg-empty"><Layers/>{plans ? 'No active subscriptions' : plans === null ? 'Subscriptions unavailable' : 'Loading subscriptions…'}</div> :
          active.map(p => <div className="mg-row" key={p.uid}><div>{p.packageName}<small>{p.dailyRatePct ?? p.startingRate}% daily rate</small></div><b>{money(p.amountUsd)}</b></div>)}
      </section>
      <section className="mg-panel">
        <h2>Recent Withdrawals <button onClick={() => onNavigateTab('withdrawals')}>View all <ArrowRight size={16}/></button></h2>
        {!history.length ? <div className="mg-empty"><History/>{payouts ? 'No withdrawals yet' : payouts === null ? 'History unavailable' : 'Loading history…'}</div> :
          history.map(w => <div key={w.uid || w.id} className="mg-row"><div>{new Date(w.createdAt).toLocaleDateString()}<small>{w.status}</small></div>
            <div>{money(w.amountUsd)}<small>Fee {money(w.feeUsd)} · Net {money(w.netAmountUsd ?? w.netUsd)}</small></div></div>)}
      </section>
    </div>
  </div>;
}
