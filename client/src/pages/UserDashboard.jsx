import React, { useEffect, useState } from 'react';
import { CandlestickChart, Headphones, Layers, LayoutGrid, Users, Wallet } from 'lucide-react';
import { LogOut, Settings2, ShieldCheck, ArrowUpRight } from 'lucide-react';

import PackagesView from './PackagesView';
import UserWithdrawalsHub from './UserWithdrawalsHub';
import TradingHubView from './TradingHubView';
import TerminalEAgentsBanner from '../components/TerminalEAgentsBanner';
import ReferralNetworkView from './ReferralNetworkView';
import NetworkTreeView from './NetworkTreeView';
import SettingsSecurityView from './SettingsSecurityView';
import OverviewView from './OverviewView';

import './MemberGold.css';
import './MemberPages.css';

const pages = {
  packages: ['Subscription Plans', 'master', 'Compare plans and manage active subscriptions.'],
  trading: ['Trading Hub', null, 'Explore market prices, order books and recent trades.'],
  referrals: ['Referral Network', 'liquidity', 'Share your link and track your team and commissions.'],
  withdrawals: ['Withdrawals', 'pilot', 'Review payout options, fees and transaction history.'],
  security: ['Account Settings', 'risk', 'Manage your profile, security and receiving accounts.'],
  support: ['Help Center', 'liquidity', 'Find answers and jump to the right account tools.'],
};

function HelpCenter({ navigate }) {
  const topics = [
    ['packages', 'Where can I see my subscriptions?', 'Open My plans to check active subscriptions, daily rates and accrued rewards.', 'Manage subscriptions'],
    ['withdrawals', 'How do I check a withdrawal?', 'Scroll to Transactions on the Withdrawals page. Use the filters to find a payout and check its status.', 'View withdrawals'],
    ['security', 'How do I change a receiving account?', 'In Account settings, choose Withdrawals to review or update your payout details.', 'Account settings'],
    ['referrals', 'Where is my invite link?', 'Use Copy or Share in Referral network. The same page shows your team and referral history.', 'Open network'],
    ['trading', 'Can I place an order?', 'Trading Hub is a market preview. Live order execution is unavailable.', 'Explore markets'],
  ];
  return <section className="mg-help">
    <div className="mg-panel">
      <h2>Common Questions</h2>
      {topics.map(([tab, question, answer, action]) => <details key={tab}>
        <summary>{question}</summary><p>{answer}</p>
        <button onClick={() => navigate(tab)}>{action} <ArrowUpRight size={16}/></button>
      </details>)}
    </div>
    <aside className="mg-panel">
      <ShieldCheck size={32}/><h2>Protect Your Account</h2>
      <p>Keep passwords, verification codes and recovery keys private. Set up two-factor authentication in Security.</p>
      <button className="mg-action" onClick={() => navigate('security')}>Open settings <ArrowUpRight size={16}/></button>
      <a href="/#faq">Safira FAQ <ArrowUpRight size={16}/></a>
    </aside>
  </section>;
}

const USER_NAV = [
  { id: 'overview', label: 'Overview', short: 'Home', icon: LayoutGrid },
  { id: 'packages', label: 'Subscriptions', short: 'Plans', icon: Layers },
  { id: 'trading', label: 'Trading Hub', short: 'Trade', icon: CandlestickChart },
  { id: 'referrals', label: 'Referral', short: 'Network', icon: Users },
  { id: 'withdrawals', label: 'Withdrawals', short: 'Payouts', icon: Wallet },
  { id: 'support', label: 'Support', short: 'Support', icon: Headphones },
];

const VALID_TABS = [...USER_NAV.map((n) => n.id), 'security'];

function getInitialTab() {
  try {
    const hashTab = window.location.hash.replace(/^#/, '').toLowerCase();
    if (VALID_TABS.includes(hashTab)) return hashTab;
    const saved = localStorage.getItem('vaultx_user_tab');
    if (saved && VALID_TABS.includes(saved)) return saved;
  } catch {
    // ignore
  }
  return 'overview';
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem('vaultx_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function UserDashboard() {
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [user, setUser] = useState(getStoredUser);

  useEffect(() => {
    const token = localStorage.getItem('vaultx_token');
    if (!token) return;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          try {
            localStorage.setItem('vaultx_user', JSON.stringify(data.user));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, []);

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username || 'Member'
    : 'Member';
  const initial = (displayName[0] || 'M').toUpperCase();

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    window.scrollTo(0, 0);
    try {
      localStorage.setItem('vaultx_user_tab', nextTab);
      window.history.replaceState(null, '', `#${nextTab}`);
    } catch {
      // ignore
    }
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem('vaultx_token');
      localStorage.removeItem('vaultx_user');
    } catch {
      // ignore
    }
    window.location.href = '/login';
  };

  const [title, agent, subtitle] = pages[activeTab] || [];
  const heading = <div>
    <small>Safira Trading Engine</small>
    <h1>{title}</h1>
    <p>{subtitle}</p>
  </div>;

  return (
    <div className="member-gold">
      <header className="mg-header">
        <div className="mg-width">
          <button className="mg-brand" aria-label="Dashboard home" onClick={() => handleTabChange('overview')}>
            <img src="/brand/safira-markets-horizontal.webp" alt="Safira Markets" />
          </button>
          <nav aria-label="Dashboard">
            {USER_NAV.map(({ id, label, icon: Icon, short }) => (
              <button key={id} aria-current={id === activeTab ? 'page' : undefined} onClick={() => handleTabChange(id)}>
                <Icon size={19} /><span>{label}</span><small>{short}</small>
              </button>
            ))}
          </nav>
          <button className="mg-profile" title="Security & settings" aria-current={activeTab === 'security' ? 'page' : undefined} aria-label="Security & settings" onClick={() => handleTabChange('security')}>
            <b>{initial}</b><span>{displayName}</span><Settings2 size={17}/>
          </button>
          <button className="mg-exit" title="Sign out" aria-label="Sign out" onClick={handleSignOut}><LogOut size={18}/></button>
        </div>
      </header>
      <main className="mg-width" data-page={activeTab}>
        {agent && <header className="mg-mast">
          {heading}
          <img src={agent === 'pilot' ? '/pilot/portrait.webp' : '/pilot/' + agent + '.webp'} alt="" />
        </header>}
        {activeTab === 'overview' ? (
          <OverviewView user={user} onNavigateTab={handleTabChange} />
        ) : activeTab === 'packages' ? (
          <PackagesView onNavigateWithdrawals={() => handleTabChange('withdrawals')} />
        ) : activeTab === 'trading' ? (
          <>
            <TerminalEAgentsBanner>{heading}</TerminalEAgentsBanner>
            <TradingHubView />
          </>
        ) : activeTab === 'referrals' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <ReferralNetworkView onNavigateWithdrawals={() => handleTabChange('withdrawals')} />
            <h2 className="mg-tree-title">Network tree</h2>
            <NetworkTreeView />
          </div>
        ) : activeTab === 'withdrawals' ? (
          <UserWithdrawalsHub />
        ) : activeTab === 'security' ? (
          <SettingsSecurityView />
        ) : (
          <HelpCenter navigate={handleTabChange} />
        )}
      </main>

    </div>
  );
}
