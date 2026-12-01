import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { liveCategories } from '../../services/categoryService';
import { CategoryOptions } from '../../portals/trader/common';
import { COMPANY_NUMBER_RE, VAT_NUMBER_RE } from '../../services/marketplaceService';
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
  const categories = liveCategories(rawState);

  const [f, setF] = useState({
    name: '',
    accountType: 'sole_trader',
    businessName: params.get('businessName') || '',
    legalName: '',
    companyNumber: '',
    vatNumber: '',
    registeredAddress: '',
    categoryId: categories[0]?.id || '',
    email: '',
    phone: params.get('phone') || '',
    postcode: params.get('postcode') || '',
    password: '',
    agree: false,
  });
  const isCompany = role === 'trader' && f.accountType === 'company';
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const validate = () => {
    const e = {};
    // Same order as the fields on screen, so the first error gets focus.
    if (!f.name.trim()) e.name = 'Enter your full name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Enter a valid email, like name@example.co.uk.';
    if (role === 'trader' && f.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a UK phone number so customers can reach you once booked.';
    if (!UK_POSTCODE.test(f.postcode.trim())) e.postcode = 'Enter a full UK postcode, like NW1 7HU.';
    if (f.password.length < 8) e.password = 'Use at least 8 characters.';
    if (isCompany) {
      if (!f.legalName.trim()) e.legalName = 'Enter the name exactly as registered at Companies House.';
      if (!COMPANY_NUMBER_RE.test(f.companyNumber.replace(/\s/g, ''))) e.companyNumber = 'Companies House numbers have 8 characters, like 09481276 or SC123456.';
      if (f.vatNumber.trim() && !VAT_NUMBER_RE.test(f.vatNumber.replace(/\s/g, ''))) e.vatNumber = 'VAT numbers look like GB123456789. Leave blank if not VAT registered.';
      if (!f.registeredAddress.trim()) e.registeredAddress = 'Enter the registered office address.';
    }
    if (role === 'trader' && !isCompany && !f.businessName.trim()) e.businessName = 'Enter your trading name, as customers will see it.';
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
    <AuthLayout audience={role} size="tall">
      <h1>{t('auth.signUp')}</h1>
      <p>
        {t('auth.haveAccount')}{' '}
        <Link className="pt-link" to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>
          {t('auth.signIn')}
        </Link>
      </p>

      <fieldset style={{ border: 0, padding: 0, margin: '0 0 var(--space-md)' }}>
        <legend className="pt-label" style={{ marginBottom: 5 }}>Join as</legend>
        <div className="pt-choices pt-choices--row pt-choices--compact">
          {[
            { v: 'customer', title: t('auth.iAmCustomer'), sub: 'Hire local trades, free' },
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
        <div className="pt-form-row">
          <Field label={t('auth.fullName')} error={errors.name} htmlFor="su-name">
            {input('name', { autoComplete: 'name', 'aria-required': 'true' })}
          </Field>
          <Field label={t('auth.email')} error={errors.email} htmlFor="su-email">
            {input('email', { type: 'email', autoComplete: 'email', inputMode: 'email', placeholder: 'name@example.co.uk', 'aria-required': 'true' })}
          </Field>
        </div>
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

        {role === 'trader' && (
          <>
            <p className="pt-auth-section">Your business</p>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="pt-label" style={{ marginBottom: 5 }}>How do you trade?</legend>
              <div className="pt-choices pt-choices--row pt-choices--compact">
                {[
                  { v: 'sole_trader', title: 'Sole trader', sub: 'Just you, one login' },
                  { v: 'company', title: 'Limited company', sub: 'Registered, add your team' },
                ].map((o) => (
                  <label key={o.v} className="pt-choice">
                    <input type="radio" name="accountType" value={o.v} checked={f.accountType === o.v} onChange={set('accountType')} />
                    <span className="pt-choice-body">
                      <strong>{o.title}</strong>
                      <span>{o.sub}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {isCompany && (
              <>
                <Field label="Registered company name" error={errors.legalName} htmlFor="su-legalName" help="As shown at Companies House.">
                  {input('legalName', { autoComplete: 'organization', 'aria-required': 'true' })}
                </Field>
                <div className="pt-form-row">
                  <Field label="Companies House number" error={errors.companyNumber} htmlFor="su-companyNumber">
                    {input('companyNumber', { placeholder: '09481276', autoCapitalize: 'characters', maxLength: 10, 'aria-required': 'true' })}
                  </Field>
                  <Field label="VAT number" optional error={errors.vatNumber} htmlFor="su-vatNumber">
                    {input('vatNumber', { placeholder: 'GB123456789', autoCapitalize: 'characters' })}
                  </Field>
                </div>
                <Field label="Registered office address" error={errors.registeredAddress} htmlFor="su-registeredAddress">
                  {input('registeredAddress', { autoComplete: 'street-address', 'aria-required': 'true' })}
                </Field>
              </>
            )}
            <div className="pt-form-row">
              <Field
                label="Trading name"
                optional={isCompany}
                error={errors.businessName}
                htmlFor="su-businessName"
                help={isCompany ? 'If customers know you by another name.' : 'As customers will see it.'}
              >
                {input('businessName', { autoComplete: 'organization' })}
              </Field>
              <Field label="Main trade" htmlFor="su-categoryId" help="Add more trades later.">
                {(a) => (
                  <select {...a} id="su-categoryId" className="lw-select" value={f.categoryId} onChange={set('categoryId')}>
                    <CategoryOptions categories={categories} />
                  </select>
                )}
              </Field>
            </div>
          </>
        )}
        <div className="pt-field">
          <label className="pt-check">
            <input id="su-agree" type="checkbox" checked={f.agree} onChange={set('agree')} aria-invalid={errors.agree ? 'true' : undefined} aria-describedby="su-agree-help" />
            <span>
              I agree to the{' '}
              <Link className="pt-link" to="/legal/terms" target="_blank" rel="noopener">terms of use</Link>
              {' '}and{' '}
              <Link className="pt-link" to="/legal/privacy" target="_blank" rel="noopener">privacy policy</Link>
              {role === 'trader' ? ', and to keep all bookings and payments on Local Workman' : ''}.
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
