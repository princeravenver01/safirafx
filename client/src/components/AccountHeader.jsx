import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export default function AccountHeader({ signup = false }) {
  const { t } = useI18n();
  return (
    <>
      <header className="sf-account-bar">
        <a href="/" aria-label="Safira Markets Home">
          <img src="/brand/safira-markets-horizontal.webp" alt="Safira Markets" width="760" height="180" />
        </a>
        <a className="sf-account-switch" href={signup ? '/login' : '/register'}>
          {t(signup ? 'auth.signInLink' : 'auth.createAccountLink')}
          <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </header>
      <div className="sf-account-art" aria-hidden="true">
        <img src={signup ? '/pilot/risk.webp' : '/pilot/portrait.webp'} alt="" />
        <span>Safira Trading Engine</span>
      </div>
    </>
  );
}
