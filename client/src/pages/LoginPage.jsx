import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import './RegisterPage.css';
import './UserAuth.css';
import AccountHeader from '../components/AccountHeader';
import LoginLoadingScreen from '../components/LoginLoadingScreen';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { useI18n } from '../i18n/I18nContext';


const ROLE_REDIRECT = {
  super_admin: '/super-admin',
  admin: '/admin',
  user: '/user',
};

export default function LoginPage() {
  const { t } = useI18n();
  const [view, setView] = useState('login'); // 'login' | 'forgot' | 'reset'

  const [identifier, setIdentifier] = useState('');
  const previewOrigin = import.meta.env.DEV && import.meta.env.VITE_LOCAL_PREVIEW_ORIGIN;
  const usePreview = previewOrigin && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
    && window.location.origin !== previewOrigin
    && identifier.trim().toLowerCase() === 'safira.preview';
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Forgot / Reset password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [requires2fa, setRequires2fa] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [redirecting, setRedirecting] = useState(false);


  const handleGoogleLogin = async (credential) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential, totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requires2fa) setRequires2fa(true);
        setErrorMsg(data.message || 'Unable to sign in with Google.');
        return;
      }
      if (data.status === 'needs_onboarding') {
        setErrorMsg('No SafiraFX account found for this Google email. Please sign up on the registration page first.');
        return;
      }
      localStorage.setItem('vaultx_user', JSON.stringify(data.user));
      setRedirecting(data.user.role || 'user');
      setTimeout(() => {
        window.location.href = ROLE_REDIRECT[data.user.role] || '/user';
      }, 3000);
    } catch {
      setErrorMsg('Network error while signing in with Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (usePreview) {
      window.location.assign(previewOrigin + '/login');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, rememberMe, totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requires2fa) {
          setRequires2fa(true);
        }
        setErrorMsg(data.message || 'Invalid credentials.');
        return;
      }

      localStorage.setItem('vaultx_user', JSON.stringify(data.user));
      setRedirecting(data.user.role || 'user');
      setTimeout(() => {
        window.location.href = ROLE_REDIRECT[data.user.role] || '/user';
      }, 3000);
    } catch {
      setErrorMsg('Network error. Please make sure the server is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Unable to send reset code.');
        return;
      }
      setView('reset');
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail,
          otp: resetOtp,
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Unable to reset password.');
        return;
      }

      setSuccessMsg(data.message || 'Password updated. You can now sign in.');
      setIdentifier(resetEmail);
      setPassword('');
      setView('login');
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetPasswordsMatch =
    confirmNewPassword.length > 0 && newPassword.length > 0 && newPassword === confirmNewPassword;

  if (redirecting) {
    return <LoginLoadingScreen role={redirecting} />;
  }

  return (
    <main className="vx-auth-viewport sf-user-auth sf-signin">
      <section className="vx-auth-shell" aria-label="SafiraFX Sign In">

        <AccountHeader />
        <div className="vx-form-panel">
          {view === 'login' && (
            <>
              <div className="vx-form-header">
                <h1 className="vx-form-title">{t('auth.signInHeading')}</h1>

              </div>

              <form className="vx-form" onSubmit={handleLogin}>
                {successMsg && (
                  <div className="vx-alert is-success" role="status">
                    <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="vx-field">
                  <label className="vx-label" htmlFor="identifier">
                    {t('auth.emailOrUsername')}
                  </label>
                  <div className="vx-input-wrap">
                    <span className="vx-input-icon">
                      <User size={16} />
                    </span>
                    <input
                      id="identifier"
                      type="text"
                      className="vx-input"
                      placeholder={t('auth.emailOrUsernamePlaceholder')}
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>

                <div className="vx-field">
                  <label className="vx-label" htmlFor="loginPassword">
                    {t('auth.password')}
                  </label>
                  <div className="vx-input-wrap">
                    <span className="vx-input-icon">
                      <Lock size={16} />
                    </span>
                    <input
                      id="loginPassword"
                      type={showPassword ? 'text' : 'password'}
                      className="vx-input has-toggle"
                      placeholder={t('auth.passwordPlaceholder')}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      autoComplete="current-password"
                      required={!usePreview}
                    />
                    <button
                      type="button"
                      className="vx-eye-btn"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {requires2fa && (
                  <div className="vx-field">
                    <label className="vx-label" htmlFor="totpCode">
                      Google Authenticator 2FA Code
                    </label>
                    <input
                      id="totpCode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      className="vx-input no-icon"
                      placeholder="Enter 6-digit authenticator code"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      required
                    />
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <label className="vx-terms" style={{ marginTop: 0 }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>{t('auth.rememberMe')}</span>
                  </label>

                  <button
                    type="button"
                    className="vx-link-gold"
                    onClick={() => {
                      setView('forgot');
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      fontSize: '0.83rem',
                    }}
                  >
                    {t('auth.forgotPassword')}
                  </button>
                </div>

                {usePreview && (
                  <div className="vx-alert" role="status">
                    This demo account uses a separate local preview. Sign in there with the same demo credentials.
                  </div>
                )}
                {errorMsg && !usePreview && (
                  <div className="vx-alert is-error" role="alert">
                    <XCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button type="submit" className="vx-btn-primary" disabled={submitting}>
                  {usePreview ? 'Open demo login' : submitting ? t('auth.signingIn') : t('auth.signInBtn')}
                  {!submitting && <ArrowRight size={17} />}
                </button>

                <div className="sf-google-option" style={{ marginTop: 10 }}>
                  <GoogleAuthButton
                    text="signin_with"
                    onCredential={handleGoogleLogin}
                    onError={setErrorMsg}
                  />
                </div>

                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 14,
                    borderTop: '1px solid var(--vx-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: '0.74rem',
                    color: 'var(--vx-text-muted)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Lock size={12} color="var(--vx-gold)" /> 256-Bit TLS Encrypted
                  </span>
                  <span>Google 2FA &amp; Email OTP Protected</span>
                </div>
              </form>
            </>
          )}

          {view === 'forgot' && (
            <>
              <div className="vx-form-header">
                <div className="vx-badge" style={{ marginBottom: 10 }}>
                  <KeyRound size={13} /> Password Recovery
                </div>
                <h1 className="vx-form-title">
                  Reset <span>password</span>
                </h1>
                <p className="vx-form-sub">
                  Enter your registered email address and we&apos;ll send a 6-digit recovery code.
                </p>
              </div>

              <form className="vx-form" onSubmit={handleForgotSubmit}>
                <div className="vx-field">
                  <label className="vx-label" htmlFor="resetEmail">
                    Email Address
                  </label>
                  <div className="vx-input-wrap">
                    <span className="vx-input-icon">
                      <Mail size={16} />
                    </span>
                    <input
                      id="resetEmail"
                      type="email"
                      className="vx-input"
                      placeholder="you@safirafx.com"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="vx-alert is-error" role="alert">
                    <XCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button type="submit" className="vx-btn-primary" disabled={submitting}>
                  {submitting ? 'Sending code...' : 'Send Recovery Code'}
                  {!submitting && <ArrowRight size={17} />}
                </button>

                <button
                  type="button"
                  className="vx-btn-ghost"
                  onClick={() => {
                    setView('login');
                    setErrorMsg('');
                  }}
                >
                  <ArrowLeft size={15} /> Back to Sign In
                </button>
              </form>
            </>
          )}

          {view === 'reset' && (
            <>
              <div className="vx-form-header">
                <h1 className="vx-form-title">
                  Set new <span>password</span>
                </h1>
                <p className="vx-form-sub">
                  Enter the 6-digit code sent to <strong style={{ color: '#f8fafc' }}>{resetEmail}</strong>.
                </p>
              </div>

              <form className="vx-form" onSubmit={handleResetSubmit}>
                <div className="vx-alert is-info">
                  <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    Check your email inbox (or spam folder) for the 6-digit recovery code.
                  </span>
                </div>

                <div className="vx-field">
                  <label className="vx-label" htmlFor="resetOtp">
                    6-Digit OTP Code
                  </label>
                  <input
                    id="resetOtp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="vx-input no-icon"
                    placeholder="Enter 6-digit code"
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                  />
                </div>

                <div className="vx-grid-2">
                  <div className="vx-field">
                    <label className="vx-label" htmlFor="newPassword">
                      New Password
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      className="vx-input no-icon"
                      placeholder="Min 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="vx-field">
                    <label className="vx-label" htmlFor="confirmNewPassword">
                      Confirm Password
                    </label>
                    <input
                      id="confirmNewPassword"
                      type="password"
                      className={`vx-input no-icon ${
                        confirmNewPassword
                          ? resetPasswordsMatch
                            ? 'is-valid'
                            : 'is-invalid'
                          : ''
                      }`}
                      placeholder="Confirm password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="vx-alert is-error" role="alert">
                    <XCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button type="submit" className="vx-btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Password'}
                  {!submitting && <CheckCircle2 size={17} />}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
