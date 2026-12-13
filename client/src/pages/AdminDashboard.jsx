import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BadgePercent,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  KeyRound,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import AdminPackageManager from './AdminPackageManager';
import AdminDepositApprovals from './AdminDepositApprovals';
import AdminWithdrawalApprovals from './AdminWithdrawalApprovals';
import AdminReceivingMethods from './AdminReceivingMethods';
import AdminPaymentGateway from './AdminPaymentGateway';
import AdminCompanyWallet from './AdminCompanyWallet';
import AdminOverviewView from './AdminOverviewView';
import AdminMembersRoles from './AdminMembersRoles';
import AdminReferralAudit from './AdminReferralAudit';
import AdminDeveloperFees from './AdminDeveloperFees';
import AdminRegistrationOtps from './AdminRegistrationOtps';
import AdminLeadership from './AdminLeadership';
import AdminProjects from './AdminProjects';
import AdminAutoSweepHistory from './AdminAutoSweepHistory';
import '../components/DashboardLayout.css';

const ADMIN_NAV = [
  { id: 'overview', label: 'Operations Overview', icon: LayoutGrid, keywords: 'home stats metrics' },
  { id: 'approvals', label: 'User Packages', icon: ShieldCheck, keywords: 'user packages crypto usdt txid receipt pending approve' },
  { id: 'receiving', label: 'Receiving Methods', icon: QrCode, keywords: 'gotyme gcash maya crypto wallet qr deposit' },
  { id: 'packages', label: 'Package Manager', icon: Layers, keywords: 'crud add edit delete tiers rates settings' },
  { id: 'payouts', label: 'Withdrawal Requests', icon: Wallet, keywords: 'withdrawals history', isFolder: true },
  { id: 'payouts_daily', label: 'Daily Rewards', icon: BadgePercent, keywords: 'daily rewards withdrawal', parent: 'payouts' },
  { id: 'payouts_introducing', label: 'Introducing Bonus', icon: Award, keywords: 'introducing bonus withdrawal', parent: 'payouts' },
  { id: 'payouts_indirect', label: 'Indirect Bonus', icon: ArrowLeftRight, keywords: 'indirect bonus withdrawal', parent: 'payouts' },
  { id: 'payouts_equity', label: 'Equity Credits', icon: Wallet, keywords: 'equity credits withdrawal', parent: 'payouts' },
];

const GOVERNANCE_NAV = [
  { id: 'members', label: 'Users', icon: Users, keywords: 'users accounts roles' },
  { id: 'otps', label: 'Registration OTPs', icon: KeyRound, keywords: 'otp verification code register email' },
  { id: 'referrals', label: 'Referral Audit', icon: ArrowLeftRight, keywords: 'bonuses levels commissions' },
  { id: 'autosweep', label: 'Auto-Sweep History', icon: RefreshCw, keywords: 'ttpay sweep gcash transfer retry', superOnly: true },
  { id: 'system', label: 'System & Admins', icon: Crown, keywords: 'super admin config', superOnly: true },
];

const TAB_TITLES = {
  overview: 'Operations Overview',
  approvals: 'User Packages',
  receiving: 'Receiving Methods',
  packages: 'Package Manager',
  payouts: 'Withdrawal Requests',
  payouts_daily: 'Withdrawal Requests — Daily Rewards',
  payouts_introducing: 'Withdrawal Requests — Introducing Bonus',
  payouts_indirect: 'Withdrawal Requests — Indirect Bonus',
  payouts_equity: 'Withdrawal Requests — Equity Credits',
  members: 'Users',
  otps: 'Registration OTPs',
  referrals: 'Referral Audit',
  autosweep: 'Auto-Sweep History',
  system: 'System & Admins',
};

export default function AdminDashboard({ role = 'admin' }) {
  const [payoutsOpen, setPayoutsOpen] = useState(() => {
    try {
      return window.location.hash.replace(/^#/, '').toLowerCase().startsWith('payouts_');
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const hash = window.location.hash.replace(/^#/, '').toLowerCase();
      if (TAB_TITLES[hash]) return hash;
    } catch {
      // ignore
    }
    return 'overview';
  });

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('vaultx_admin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('vip_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('vip_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  const [ecosystem, setEcosystem] = useState({
    metrics: { totalMembers: 0, activePackagesCount: 0, totalVolumeUsd: 0, totalRewardsUsd: 0 },
  });

  const currentUser = useMemo(() => {
    try {
      const raw = localStorage.getItem('vaultx_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    fetch('/api/referrals/ecosystem')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setEcosystem(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const handleShortcut = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (collapsed) setCollapsed(false);
        setTimeout(() => searchRef.current?.focus(), 40);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleShortcut);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleShortcut);
    };
  }, [collapsed]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('vaultx_admin_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSelectNav = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
    try {
      window.history.replaceState(null, '', `#${id}`);
    } catch {
      // ignore
    }
  };

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handleLogout = () => {
    setProfileOpen(false);
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = () => {
    localStorage.removeItem('vaultx_user');
    window.location.href = role === 'super_admin' ? '/master/login' : '/admin/login';
  };

  const q = searchQuery.trim().toLowerCase();
  const matches = (item) =>
    !q || item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q);

  const visibleAdminNav = ADMIN_NAV.filter(matches);
  const visibleGovNav = GOVERNANCE_NAV.filter(
    (item) => (!item.superOnly || role === 'super_admin') && matches(item)
  );

  const displayName = currentUser
    ? `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() ||
      `@${currentUser.username}`
    : role === 'super_admin'
      ? 'Super Admin'
      : 'SafiraFX Admin';

  const initials = currentUser
    ? `${(currentUser.firstName || 'A')[0]}${(currentUser.lastName || 'D')[0]}`.toUpperCase()
    : 'AD';

  return (
    <div className="vx-dash-shell">
      <div
        className={`vx-sidebar-backdrop ${mobileOpen ? 'is-open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Admin Sidebar */}
      <aside
        className={`vx-sidebar ${collapsed ? 'is-collapsed' : ''} ${
          mobileOpen ? 'is-mobile-open' : ''
        }`}
        aria-label="Admin Navigation"
      >
        <div className="vx-sidebar-head">
          <div className="vx-brand-box">
            {!collapsed && (
              <a
                href={role === 'super_admin' ? '/super-admin' : '/admin'}
                aria-label="SafiraFX Admin"
                style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}
              >
                <img
                  src={theme === 'light' ? '/logo_B.png' : '/logo_W.png'}
                  alt="SafiraFX"
                  style={{ height: 32, width: 'auto', objectFit: 'contain', display: 'block' }}
                />
              </a>
            )}

            <button
              type="button"
              className="vx-collapse-btn"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          </div>

          <button
            type="button"
            className="vx-mobile-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={15} />
          </button>
        </div>



        <nav className="vx-sidebar-nav">
          {visibleAdminNav.length > 0 && (
            <div>
              <div className="vx-nav-group-label">{collapsed ? '•••' : 'Operations'}</div>
              <div className="vx-nav-list">
                {visibleAdminNav.filter((item) => !item.parent).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const children = item.isFolder
                    ? visibleAdminNav.filter((c) => c.parent === item.id)
                    : [];
                  const isGroupOpen = item.isFolder && (payoutsOpen || activeTab.startsWith('payouts_'));

                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        className={`vx-nav-item ${isActive ? 'is-active' : ''}`}
                        onClick={() => {
                          if (item.isFolder) {
                            setPayoutsOpen((prev) => !prev);
                          } else {
                            handleSelectNav(item.id);
                          }
                        }}
                        title={collapsed ? item.label : undefined}
                      >
                        <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} style={{ flexShrink: 0 }} />
                        {!collapsed && <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>}
                        {item.isFolder && !collapsed && (
                          <ChevronRight
                            size={14}
                            style={{
                              transform: isGroupOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                              transition: 'transform 0.22s ease',
                              opacity: 0.75
                            }}
                          />
                        )}
                      </button>

                      {item.isFolder && !collapsed && (
                        <div
                          style={{
                            maxHeight: isGroupOpen ? `${children.length * 44}px` : '0px',
                            opacity: isGroupOpen ? 1 : 0,
                            overflow: 'hidden',
                            transition: 'max-height 0.25s ease, opacity 0.2s ease',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px',
                            paddingLeft: '14px',
                            marginTop: isGroupOpen ? '4px' : '0px',
                          }}
                        >
                          {children.map((child) => {
                            const ChildIcon = child.icon;
                            const isChildActive = activeTab === child.id;
                            return (
                              <button
                                key={child.id}
                                type="button"
                                className={`vx-nav-item ${isChildActive ? 'is-active' : ''}`}
                                style={{ fontSize: '0.84rem', paddingLeft: '14px' }}
                                onClick={() => handleSelectNav(child.id)}
                              >
                                <ChildIcon size={14} strokeWidth={isChildActive ? 2.2 : 1.8} style={{ flexShrink: 0 }} />
                                <span>{child.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {visibleGovNav.length > 0 && (
            <div>
              <div className="vx-nav-group-label">{collapsed ? '•••' : 'Governance'}</div>
              <div className="vx-nav-list">
                {visibleGovNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`vx-nav-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleSelectNav(item.id)}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} style={{ flexShrink: 0 }} />
                      {!collapsed && <span>{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="vx-dash-center">
        <header className="vx-topbar">
          <div className="vx-topbar-left">
            <button
              type="button"
              className="vx-mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={17} />
            </button>

            <div className="vx-breadcrumb">
              <Shield size={15} color="var(--vx-gold)" />
              <span>{role === 'super_admin' ? 'Super Admin' : 'Admin Console'}</span>
              <span>/</span>
              <strong>{TAB_TITLES[activeTab] || 'Operations Overview'}</strong>
            </div>
          </div>

          <div className="vx-topbar-search">
            <Search size={15} style={{ color: 'var(--vx-text-muted)', flexShrink: 0 }} />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search or type a command"
              aria-label="Search or type a command"
            />
            <span className="vx-kbd-pill">⌘ + Space</span>
          </div>

          <div className="vx-topbar-right">
            <div className="vx-theme-pill" role="group" aria-label="Theme mode">
              <button
                type="button"
                className={`vx-theme-pill-btn ${theme === 'light' ? 'is-active' : ''}`}
                onClick={() => setTheme('light')}
                aria-label="Light mode"
              >
                <Sun size={13} />
                <span>Light</span>
              </button>
              <button
                type="button"
                className={`vx-theme-pill-btn ${theme === 'dark' ? 'is-active' : ''}`}
                onClick={() => setTheme('dark')}
                aria-label="Dark mode"
              >
                <Moon size={13} />
                <span>Dark</span>
              </button>
            </div>
            <span
              className="vx-feed-badge"
              style={{
                background: 'rgba(212, 175, 55, 0.12)',
                border: '1px solid rgba(212, 175, 55, 0.32)',
                color: 'var(--vx-gold)',
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '11px',
                letterSpacing: '0.06em',
              }}
            >
              {role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}
            </span>

            <button
              type="button"
              className="vx-icon-action"
              onClick={() => window.location.reload()}
              title="Refresh"
              aria-label="Refresh"
            >
              <RefreshCw size={15} />
            </button>

            <div className="vx-profile-wrap" ref={profileRef}>
              <button
                type="button"
                className="vx-profile-trigger"
                onClick={() => setProfileOpen((v) => !v)}
              >
                <span className="vx-avatar">{initials}</span>
                <span>{displayName}</span>
                <ChevronDown size={13} color="var(--vx-text-muted)" />
              </button>

              {profileOpen && (
                <div className="vx-profile-menu" role="menu">
                  <div className="vx-profile-menu-head">
                    <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{displayName}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--vx-gold)' }}>
                      @{currentUser?.username || 'admin'} •{' '}
                      {role === 'super_admin' ? 'Super Admin' : 'Admin'}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    className="vx-profile-menu-item"
                    onClick={() => {
                      window.location.href = '/user';
                    }}
                  >
                    <LayoutGrid size={14} /> User Portal
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="vx-profile-menu-item is-danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="vx-dash-content">
          {activeTab === 'packages' ? (
            <AdminPackageManager />
          ) : activeTab === 'approvals' ? (
            <AdminDepositApprovals />
          ) : activeTab === 'receiving' ? (
            <AdminReceivingMethods />
          ) : activeTab === 'gateway' ? (
            <AdminPaymentGateway />
          ) : activeTab === 'company_wallet' ? (
            <AdminCompanyWallet />
          ) : activeTab === 'payouts_equity' ? (
            <div className="vx-panel" style={{ textAlign: 'center', padding: '56px 24px' }}>
              <div style={{ fontSize: '0.78rem', letterSpacing: '0.12em', color: 'var(--vx-gold)', textTransform: 'uppercase', marginBottom: 8 }}>
                Withdrawal Requests
              </div>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 8 }}>Equity Credits</h2>
              <p style={{ color: 'var(--vx-text-muted)', maxWidth: 420, margin: '0 auto' }}>
                Coming Soon — Equity Credits withdrawals and tracking will be available in a future update.
              </p>
            </div>
          ) : activeTab.startsWith('payouts') ? (
            <AdminWithdrawalApprovals category={activeTab} />
          ) : activeTab === 'developer_fees' ? (
            <AdminDeveloperFees role={role} adminUsername={currentUser?.username || 'admin'} />
          ) : activeTab === 'members' ? (
            <AdminMembersRoles currentRole={role} />
          ) : activeTab === 'otps' ? (
            <AdminRegistrationOtps />
          ) : activeTab === 'leadership' ? (
            <AdminLeadership adminUsername={currentUser?.username || 'admin'} />
          ) : activeTab === 'projects' ? (
            <AdminProjects />
          ) : activeTab === 'referrals' ? (
            <AdminReferralAudit />
          ) : activeTab === 'autosweep' && role === 'super_admin' ? (
            <AdminAutoSweepHistory role={role} />
          ) : activeTab === 'system' && role === 'super_admin' ? (
            <div className="vx-ov-page">
              <section className="vx-ov-hero">
                <div>
                  <div className="vx-active-eyebrow">
                    <Crown size={13} /> Master Admin Node • master.vipholdings.com
                  </div>
                  <h1>
                    Master Admin <span>Control</span>
                  </h1>
                  <p>
                    Exclusive governance console for the Developer / Super Admin. Regular admins are
                    blocked from this subdomain and cannot approve 5% developer fee payouts.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="vx-btn-primary"
                    style={{ width: 'auto', padding: '0 16px', height: 38 }}
                    onClick={() => handleSelectNav('developer_fees')}
                  >
                    <BadgePercent size={15} /> Review 5% Developer Fees
                  </button>
                  <button
                    type="button"
                    className="vx-btn-ghost"
                    style={{ height: 38 }}
                    onClick={() => handleSelectNav('members')}
                  >
                    <Users size={15} /> Manage Admins &amp; Members
                  </button>
                </div>
              </section>
            </div>
          ) : (
            <AdminOverviewView
              role={role}
              adminUsername={currentUser?.username || 'admin'}
              onNavigateTab={handleSelectNav}
            />
          )}
        </main>
      </div>

      {logoutConfirmOpen && (
        <div className="vx-modal-backdrop" role="dialog" aria-modal="true" aria-label="Sign out confirmation">
          <div className="vx-modal-card" style={{ maxWidth: 400, gridTemplateColumns: '1fr', padding: 24 }}>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 8 }}>
              Sign Out of Admin Console?
            </div>
            <p style={{ margin: '0 0 18px', fontSize: '0.84rem', color: 'var(--vx-text-muted)' }}>
              Are you sure you want to sign out?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="vx-btn-ghost"
                style={{ height: 38 }}
                onClick={() => setLogoutConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="vx-btn-primary"
                style={{ width: 'auto', padding: '0 18px', height: 38 }}
                onClick={confirmLogout}
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

