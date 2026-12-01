import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Field, Spinner } from '../../portal/ui';
import AuthLayout from './AuthLayout';

const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

export default function SignupPage() {
  const { t } = useTranslation();
  const { register, rawState } = useMarketplace();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const role = params.get('role') === 'trader' ? 'trader' : 'customer';
  const next = params.get('next');
  const categories = rawState.categories.filter((c) => c.active !== false);

  const [f, setF] = useState({ name: '', businessName: '', categoryId: categories[0]?.id || '', email: '', phone: '', postcode: '', password: '', agree: false });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const validate = () => {
    const e = {};
    if (!f.name.trim()) e.name = 'Enter your full name.';
    if (role === 'trader' && !f.businessName.trim()) e.businessName = 'Enter your trading name, as customers will see it.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Enter a valid email, like name@example.co.uk.';
    if (role === 'trader' && f.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a UK phone number so customers can reach you once booked.';
    if (!UK_POSTCODE.test(f.postcode.trim())) e.postcode = 'Enter a full UK postcode, like NW1 7HU.';
    if (f.password.length < 8) e.password = 'Use at least 8 characters.';
    if (!f.agree) e.agree = 'Accept the terms to continue.';
    return e;
  };

  const submit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`su-${first}`)?.focus();
      return;
    }
    setBusy(true);
    const res = register({ ...f, role });
    setBusy(false);
    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    if (role === 'trader') navigate('/trader/onboarding', { replace: true });
    else navigate(next && !/^\/(trader|admin)/.test(next) ? next : '/customer', { replace: true });
  };

  const input = (k, props = {}) => (a) => <input {...a} id={`su-${k}`} className="lw-input" value={f[k]} onChange={set(k)} {...props} />;

  return (
    <AuthLayout audience={role}>
      <h1>{t('auth.signUp')}</h1>
      <p>
        {t('auth.haveAccount')}{' '}
        <Link className="pt-link" to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>
          {t('auth.signIn')}
        </Link>
      </p>

      <fieldset style={{ border: 0, padding: 0, margin: '0 0 var(--space-lg)' }}>
        <legend className="pt-label" style={{ marginBottom: 6 }}>Account type</legend>
        <div className="pt-choices pt-choices--row">
          {[
            { v: 'customer', title: t('auth.iAmCustomer'), sub: 'Free, always' },
            { v: 'trader', title: t('auth.iAmTrader'), sub: '£50 a month, no lead fees' },
          ].map((o) => (
            <label key={o.v} className="pt-choice">
              <input
                type="radio"
                name="role"
                checked={role === o.v}
                onChange={() => {
                  setParams((p) => {
                    const n = new URLSearchParams(p);
                    n.set('role', o.v);
                    return n;
                  }, { replace: true });
                  setErrors({});
                }}
              />
              <span className="pt-choice-body">
                <strong>{o.title}</strong>
                <span>{o.sub}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {errors.form && (
        <div className="pt-banner pt-banner--danger" role="alert">
          <div className="pt-banner-body">
            <strong>{errors.form}</strong>
          </div>
        </div>
      )}

      <form className="pt-form" onSubmit={submit} noValidate>
        <Field label={t('auth.fullName')} error={errors.name} htmlFor="su-name">
          {input('name', { autoComplete: 'name', 'aria-required': 'true' })}
        </Field>
        {role === 'trader' && (
          <div className="pt-form-row">
            <Field label="Trading name" error={errors.businessName} htmlFor="su-businessName">
              {input('businessName', { autoComplete: 'organization', 'aria-required': 'true' })}
            </Field>
            <Field label="Main trade" htmlFor="su-categoryId" help="Add more trades later in your storefront.">
              {(a) => (
                <select {...a} id="su-categoryId" className="lw-select" value={f.categoryId} onChange={set('categoryId')}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
        )}
        <Field label={t('auth.email')} error={errors.email} htmlFor="su-email">
          {input('email', { type: 'email', autoComplete: 'email', inputMode: 'email', 'aria-required': 'true' })}
        </Field>
        <div className="pt-form-row">
          <Field label={t('auth.phone')} optional={role === 'customer'} error={errors.phone} htmlFor="su-phone" help={role === 'customer' ? 'For booking reminders by text.' : ''}>
            {input('phone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '07700 900123' })}
          </Field>
          <Field label={role === 'trader' ? 'Base postcode' : 'Home postcode'} error={errors.postcode} htmlFor="su-postcode">
            {input('postcode', { autoComplete: 'postal-code', placeholder: 'NW1 7HU', 'aria-required': 'true' })}
          </Field>
        </div>
        <Field label={t('auth.password')} error={errors.password} help="At least 8 characters." htmlFor="su-password">
          {input('password', { type: 'password', autoComplete: 'new-password', 'aria-required': 'true' })}
        </Field>
        <div className="pt-field">
          <label className="pt-check">
            <input id="su-agree" type="checkbox" checked={f.agree} onChange={set('agree')} aria-invalid={errors.agree ? 'true' : undefined} aria-describedby="su-agree-help" />
            <span>
              I agree to the terms of use and privacy policy{role === 'trader' ? ', and to keep all bookings and payments on Local Workman' : ''}.
            </span>
          </label>
          <div id="su-agree-help" className={`pt-help ${errors.agree ? 'is-error' : ''}`}>{errors.agree || ''}</div>
        </div>
        <button type="submit" className="lw-btn lw-btn-primary pt-btn-block" aria-busy={busy || undefined}>
          {busy && <Spinner />} {role === 'trader' ? 'Continue to trader setup' : t('auth.signUp')}
        </button>
      </form>
    </AuthLayout>
  );
}
