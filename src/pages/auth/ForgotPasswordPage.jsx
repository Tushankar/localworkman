import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, ChevronLeftIcon } from '../../components/Icons';
import { Field } from '../../portal/ui';
import AuthLayout from './AuthLayout';

// Frontend only: the API will email a signed reset link. The confirmation is
// deliberately identical whether or not the address exists (no account probing).
export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Enter the email you signed up with, like name@example.co.uk.');
      document.getElementById('fp-email')?.focus();
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <AuthLayout>
      <Link to="/login" className="pt-auth-backlink">
        <ChevronLeftIcon size={14} />
        Back to sign in
      </Link>
      <h1>Reset your password</h1>
      {sent ? (
        <div className="pt-stack">
          <div className="pt-banner pt-banner--ok" role="status">
            <CheckIcon size={18} />
            <div className="pt-banner-body">
              <strong>Check {email}</strong>
              <p>If an account uses this address, a reset link is on its way. It expires in 30 minutes.</p>
            </div>
          </div>
          <Link to="/login" className="lw-btn lw-btn-outline">
            {t('auth.signIn')}
          </Link>
        </div>
      ) : (
        <>
          <p>We will email you a link to choose a new password.</p>
          <form className="pt-form" onSubmit={submit} noValidate>
            <Field label={t('auth.email')} error={error} htmlFor="fp-email">
              {(a) => <input {...a} className="lw-input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-required="true" />}
            </Field>
            <button type="submit" className="lw-btn lw-btn-primary pt-btn-block">
              {t('auth.resetLink')}
            </button>
          </form>
          <div className="pt-auth-note">
            <p>
              Signed up with your mobile number?{' '}
              <Link className="pt-link" to="/login?method=sms">
                Sign in with a text code
              </Link>{' '}
              instead, no password needed.
            </p>
          </div>
        </>
      )}
    </AuthLayout>
  );
}
