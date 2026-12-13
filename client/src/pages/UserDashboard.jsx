import React, { useEffect, useState } from 'react';
import { CandlestickChart, Headphones, Layers, LayoutGrid, Users, Wallet } from 'lucide-react';
import PackagesView from './PackagesView';
import UserWithdrawalsHub from './UserWithdrawalsHub';
import TradingHubView from './TradingHubView';
import ReferralNetworkView from './ReferralNetworkView';
import NetworkTreeView from './NetworkTreeView';
import SettingsSecurityView from './SettingsSecurityView';
import OverviewView from './OverviewView';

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
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(getStoredUser);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const currentNav = USER_NAV.find((n) => n.id === activeTab);

  return (
    <div className="vx-user-topnav-shell">
      <style>{`
        .vx-user-topnav-shell {
          min-height: 100vh;
          background: #0b0c0f;
          color: #f5f5f5;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .vx-ut-header {
          background: #101116;
          border-bottom: 1px solid rgba(192, 198, 208, 0.1);
          position: sticky;
          top: 0;
          z-index: 50;
          transition: background 0.25s ease, backdrop-filter 0.25s ease, box-shadow 0.25s ease;
        }
        .vx-ut-header.is-scrolled {
          background: rgba(16, 17, 22, 0.72);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border-bottom-color: rgba(212, 175, 55, 0.22);
          box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
        }
        .vx-ut-header-inner {
          max-width: 1440px;
          margin: 0 auto;
          padding: 0 28px;
          height: 74px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }
        .vx-ut-left {
          display: flex;
          align-items: center;
          gap: 32px;
          overflow-x: auto;
        }
        .vx-ut-logo {
          height: 96px;
          width: auto;
          object-fit: contain;
          flex-shrink: 0;
          cursor: pointer;
          display: block;
          margin-right: 64px;
        }
        .vx-ut-nav {
          display: flex;
          align-items: center;
          gap: 22px;
          height: 74px;
        }
        .vx-ut-link {
          background: none;
          border: none;
          color: #9ca3af;
          font-size: 0.86rem;
          font-weight: 500;
          height: 74px;
          padding: 0 2px;
          cursor: pointer;
          position: relative;
          white-space: nowrap;
          transition: color 0.15s ease;
        }
        .vx-ut-link:hover { color: #ffffff; }
        .vx-ut-link.is-active {
          color: #f5d77f;
          font-weight: 600;
        }
        .vx-ut-link.is-active::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 2px;
          background: linear-gradient(90deg, #f5d77f, #d4af37);
        }
        .vx-ut-right {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-shrink: 0;
        }
        .vx-ut-user {
          display: flex;
          align-items: center;
          gap: 9px;
          cursor: pointer;
          font-size: 0.84rem;
          color: #e5e7eb;
        }
        .vx-ut-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, rgba(212, 175, 55, 0.3), rgba(192, 198, 208, 0.15));
          border: 1px solid rgba(212, 175, 55, 0.5);
          color: #f5d77f;
          font-weight: 700;
          font-size: 0.8rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .vx-ut-outline-btn {
          background: transparent;
          border: 1px solid rgba(212, 175, 55, 0.55);
          color: #f5d77f;
          border-radius: 999px;
          padding: 7px 16px;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .vx-ut-outline-btn:hover {
          background: rgba(212, 175, 55, 0.12);
        }
        .vx-ut-main {
          max-width: 1440px;
          margin: 0 auto;
          padding: 24px 28px 40px;
        }
        .vx-ut-pagehead {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 22px;
          flex-wrap: wrap;
          gap: 12px;
        }
        .vx-ut-pagehead h1 {
          font-size: 1.75rem;
          font-weight: 700;
          color: #ffffff;
          margin: 0 0 4px;
        }
        .vx-ut-pagehead p {
          font-size: 0.82rem;
          color: #8b95a5;
          margin: 0;
        }
        .vx-mobile-dock { display: none; }
        @media (max-width: 820px) {
          .vx-ut-header-inner {
            height: 60px;
            padding: 0 16px;
          }
          .vx-ut-logo { height: 42px; }
          .vx-ut-nav { display: none; }
          .vx-ut-user {
            background: rgba(255, 255, 255, 0.04);
            border: 1px solid rgba(192, 198, 208, 0.14);
            border-radius: 999px;
            padding: 3px 10px 3px 4px;
            font-size: 0.76rem;
          }
          .vx-ut-avatar { width: 26px; height: 26px; font-size: 0.72rem; }
          .vx-ut-outline-btn { padding: 6px 12px; font-size: 0.74rem; }
          .vx-ut-main { padding: 18px 16px 94px; }
          .vx-mobile-dock {
            display: flex;
            align-items: center;
            justify-content: space-around;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            height: 64px;
            padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px));
            background: rgba(14, 15, 20, 0.92);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border-top: 1px solid rgba(212, 175, 55, 0.25);
            border-radius: 18px 18px 0 0;
            box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.55);
            z-index: 90;
          }
          .vx-mob-item {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
            background: none;
            border: none;
            color: #71717a;
            font-size: 0.65rem;
            font-weight: 600;
            white-space: nowrap;
            padding: 6px 2px;
            cursor: pointer;
            position: relative;
            transition: color 0.18s ease;
          }
          .vx-mob-item.is-active {
            color: #f5d77f;
          }
          .vx-mob-item.is-active::before {
            content: '';
            position: absolute;
            top: -6px;
            width: 24px;
            height: 2.5px;
            border-radius: 999px;
            background: linear-gradient(90deg, #f5d77f, #d4af37);
          }
        }
      `}</style>

      <header className={`vx-ut-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="vx-ut-header-inner">
          <div className="vx-ut-left">
          <img
            src="/logo_W.png"
            alt="SafiraFX"
            className="vx-ut-logo"
            onClick={() => handleTabChange('overview')}
          />
          <nav className="vx-ut-nav">
            {USER_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`vx-ut-link ${activeTab === item.id ? 'is-active' : ''}`}
                onClick={() => handleTabChange(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="vx-ut-right">
          <div className="vx-ut-user" onClick={() => handleTabChange('security')} title="Security & Settings">
            <span className="vx-ut-avatar">{initial}</span>
            <span>{displayName}</span>
          </div>
          <button type="button" className="vx-ut-outline-btn" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
        </div>
      </header>

      <main className="vx-ut-main">
        <div className="vx-ut-pagehead">
          <div>
            <h1>{currentNav ? currentNav.label : 'Security & 2FA'}</h1>
            <p>Take full control of your SafiraFX portfolio — track, manage, and grow your assets seamlessly.</p>
          </div>
          <button
            type="button"
            className="vx-ut-outline-btn"
            onClick={() => handleTabChange('withdrawals')}
          >
            New Transfer / Withdraw
          </button>
        </div>

        {activeTab === 'overview' ? (
          <OverviewView onNavigateTab={handleTabChange} />
        ) : activeTab === 'packages' ? (
          <PackagesView onNavigateWithdrawals={() => handleTabChange('withdrawals')} />
        ) : activeTab === 'trading' ? (
          <TradingHubView />
        ) : activeTab === 'referrals' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <ReferralNetworkView onNavigateWithdrawals={() => handleTabChange('withdrawals')} />
            <NetworkTreeView />
          </div>
        ) : activeTab === 'withdrawals' ? (
          <UserWithdrawalsHub />
        ) : activeTab === 'security' ? (
          <SettingsSecurityView />
        ) : (
          <div className="vx-panel" style={{ padding: 28, borderRadius: 18, background: '#14151a', border: '1px solid rgba(192,198,208,0.1)' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.1rem' }}>SafiraFX Support Desk</h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#8b95a5' }}>
              Need help with deposits, subscriptions, or withdrawals? Contact our support team anytime.
            </p>
          </div>
        )}
      </main>

      <nav className="vx-mobile-dock" aria-label="Mobile Navigation">
        {USER_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`vx-mob-item ${isActive ? 'is-active' : ''}`}
              onClick={() => handleTabChange(item.id)}
            >
              <Icon size={18} strokeWidth={isActive ? 2.2 : 1.7} />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
