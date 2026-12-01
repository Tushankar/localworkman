import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { portalPathFor, useMarketplace } from '../../hooks/useMarketplace';
import { Field, Segmented, Spinner } from '../../portal/ui';
import AuthLayout from './AuthLayout';

const DEMO = [
  { id: 'u-c1', name: 'Sarah Mitchell', note: 'Customer with a live quote, an invoice due and a paid job' },
  { id: 'u-c2', name: 'Oliver Bennett', note: 'Customer with two new requests' },
  { id: 'u-t1', name: 'James Thornton', note: 'Company owner, Thames & Co. Plumbing Ltd' },
  { id: 'u-t1a', name: 'Hannah Thornton', note: 'Company admin, Thames & Co. Plumbing Ltd' },
  { id: 'u-t1e', name: 'Ryan Cole', note: 'Engineer, sees only assigned jobs' },
  { id: 'u-t3', name: 'Aisha Khan', note: 'Sole trader, Crown Heating & Boilers' },
  { id: 'u-t4', name: 'Tom Albion', note: 'Trader in the 7-day payment grace period' },
  { id: 'u-t5', name: 'Dan Kowalski', note: 'Trader awaiting verification' },
  { id: 'u-a1', name: 'Platform Admin', note: 'Super Admin control panel' },
];

export default function LoginPage() {
  const { t } = useTranslation();
  const { login, loginWithPhone, quickLogin, resetDemo } = useMarketplace();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');
  const [mode, setMode] = useState('email');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const finish = (user) => {
    const dest = next && next.startsWith(portalPathFor(user.role)) ? next : next && !/^\/(customer|trader|admin)/.test(next) && user.role === 'customer' ? next : portalPathFor(user.role);
    navigate(dest, { replace: true });
  };

  const submitEmail = (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) errs.email = 'Enter the email you signed up with, like name@example.co.uk.';
    if (!password) errs.password = 'Enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(errs.email ? 'login-email' : 'login-password')?.focus();
      return;
    }
    setBusy(true);
    const res = login({ email, password });
    setBusy(false);
    if (res.ok) finish(res.result);
    else {
      setErrors({ form: res.error });
      document.getElementById('login-password')?.focus();
    }
  };

  const submitPhone = (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (!codeSent) {
      if (digits.length < 10 || digits.length > 13) {
        setErrors({ phone: 'Enter a UK mobile number, like 07700 900123.' });
        document.getElementById('login-phone')?.focus();
        return;
      }
      setErrors({});
      // API handoff: POST /auth/otp sends the SMS. Frontend-only, this step just advances.
      setCodeSent(true);
      setTimeout(() => document.getElementById('login-code')?.focus(), 0);
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setErrors({ code: 'Enter the 6-digit code from the text message.' });
      document.getElementById('login-code')?.focus();
      return;
    }
    const res = loginWithPhone(phone);
    if (res.ok) finish(res.result);
    else setErrors({ form: res.error });
  };

  return (
    <AuthLayout>
      <h1>{t('auth.signIn')}</h1>
      <p>
        {t('auth.noAccount')}{' '}
        <Link className="pt-link" to={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`}>
          {t('auth.signUp')}
        </Link>
      </p>

      <div style={{ marginBottom: 'var(--space-lg)' }}>
        <Segmented
          label="Sign-in method"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setErrors({});
          }}
          options={[
            { value: 'email', label: t('auth.withEmail') },
            { value: 'sms', label: t('auth.withPhone') },
          ]}
        />
      </div>

      {errors.form && (
        <div className="pt-banner pt-banner--danger" role="alert">
          <div className="pt-banner-body">
            <strong>{errors.form}</strong>
            {mode === 'sms' && /No account/.test(errors.form) && (
              <p>
                <Link className="pt-link" to="/signup">
                  {t('auth.signUp')}
                </Link>
              </p>
            )}
          </div>
        </div>
      )}

      {mode === 'email' ? (
        <form className="pt-form" onSubmit={submitEmail} noValidate>
          <Field label={t('auth.email')} error={errors.email} htmlFor="login-email">
            {(a) => (
              <input {...a} className="lw-input" type="email" name="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-required="true" />
            )}
          </Field>
          <Field label={t('auth.password')} error={errors.password} htmlFor="login-password">
            {(a) => (
              <input {...a} className="lw-input" type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-required="true" />
            )}
          </Field>
          <div className="pt-row" style={{ justifyContent: 'space-between' }}>
            <Link className="pt-link" to="/forgot-password">
              {t('auth.forgot')}
            </Link>
          </div>
          <button type="submit" className="lw-btn lw-btn-primary pt-btn-block" aria-busy={busy || undefined}>
            {busy && <Spinner />} {t('auth.signIn')}
          </button>
        </form>
      ) : (
        <form className="pt-form" onSubmit={submitPhone} noValidate>
          <Field label={t('auth.phone')} error={errors.phone} help={codeSent ? `Code sent to ${phone}.` : 'We text you a 6-digit code. Standard rates apply.'} htmlFor="login-phone">
            {(a) => (
              <input {...a} className="lw-input" type="tel" name="tel" autoComplete="tel" inputMode="tel" placeholder="07700 900123" value={phone} readOnly={codeSent} onChange={(e) => setPhone(e.target.value)} aria-required="true" />
            )}
          </Field>
          {codeSent && (
            <Field label="6-digit code" error={errors.code} help="Demo: any 6 digits are accepted." htmlFor="login-code">
              {(a) => (
                <input {...a} className="lw-input" type="text" name="one-time-code" autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} aria-required="true" />
              )}
            </Field>
          )}
          <button type="submit" className="lw-btn lw-btn-primary pt-btn-block">
            {codeSent ? t('auth.verify') : t('auth.sendCode')}
          </button>
          {codeSent && (
            <button
              type="button"
              className="lw-btn pt-btn-ghost"
              onClick={() => {
                setCodeSent(false);
                setCode('');
              }}
            >
              Use a different number
            </button>
          )}
        </form>
      )}

      <details className="pt-demo">
        <summary>{t('auth.demoAccounts')}</summary>
        <p className="pt-muted pt-small" style={{ margin: 'var(--space-xs) 0' }}>
          Password for every demo account is demo1234 (admin1234 for the admin). Invite link demo: /join?invite=inv-demo1. Remove this panel before launch.
        </p>
        <div className="pt-demo-list">
          {DEMO.map((d) => (
            <button
              key={d.id}
              type="button"
              className="pt-pop-item"
              onClick={() => {
                const u = quickLogin(d.id);
                if (u) finish(u);
              }}
            >
              <span className="pt-notif-text">
                <span className="pt-strong">{d.name}</span>
                <time>{d.note}</time>
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" style={{ marginTop: 'var(--space-xs)' }} onClick={resetDemo}>
          {t('auth.resetDemo')}
        </button>
      </details>
    </AuthLayout>
  );
}
