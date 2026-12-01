import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import logoImg from '../../assets/localworkman-logo.png';
import { CheckIcon, LockIcon, UploadIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { liveCategories } from '../../services/categoryService';
import { ACCOUNT_TYPES, effectiveSubscription } from '../../services/marketplaceService';
import { formatGBP, vatOf } from '../../utils/formatters';
import { Field, MoneyInput, Panel, Spinner, useUrlState } from '../../portal/ui';
import { LanguageSwitcher } from '../../portal/shell/TopbarControls';
import {
  CategoryChecklist,
  CompanyFields,
  downscaleImage,
  emptyCompany,
  isCompany,
  normaliseCompany,
  RequiredDocsChecklist,
  useRequiredDocs,
  validateCompany,
  formatCardNumber,
  formatExpiry,
  FULL_POSTCODE,
  PostcodeChips,
} from './common';

const STEPS = ['business', 'trades', 'credentials', 'subscription'];

export default function TraderOnboarding() {
  const { t } = useTranslation();
  const { myTrader, currentUser, rawState, logout } = useMarketplace();
  const [step, setStep] = useUrlState('step', 'business');
  const idx = Math.max(0, STEPS.indexOf(step));

  if (!myTrader) return <Navigate to="/login" replace />;
  if (effectiveSubscription(myTrader, rawState.settings) !== 'incomplete') return <Navigate to="/trader" replace />;

  const go = (i) => setStep(STEPS[Math.min(STEPS.length - 1, Math.max(0, i))]);

  return (
    <div className="pt-app tr-onb">
      <header className="pt-topbar">
        <div className="pt-topbar-start">
          <Link to="/" className="pt-brand" aria-label="Local Workman home">
            <img src={logoImg} alt="" width="131" height="32" />
          </Link>
        </div>
        <div className="pt-topbar-end">
          <span className="pt-muted pt-hide-sm">{currentUser.email}</span>
          <LanguageSwitcher compact />
          <button type="button" className="lw-btn pt-btn-ghost" onClick={logout}>
            {t('nav.signOut')}
          </button>
        </div>
      </header>
      <main id="pt-main" className="pt-main">
        <div className="pt-container tr-onb-wrap">
          <div className="pt-pagehead">
            <div>
              <h1>{t('trader.onboarding.title')}</h1>
              <p>Four short steps. Your storefront goes live in search when the subscription starts.</p>
            </div>
          </div>
          <ol className="pt-steps" aria-label="Setup progress">
            {STEPS.map((s, i) => (
              <li key={s} className={i < idx ? 'is-done' : ''} aria-current={i === idx ? 'step' : undefined}>
                {t(`trader.step.${s}`)}
              </li>
            ))}
          </ol>
          {step === 'business' && <BusinessStep onNext={() => go(1)} />}
          {step === 'trades' && <TradesStep onNext={() => go(2)} onBack={() => go(0)} />}
          {step === 'credentials' && <CredentialsStep onNext={() => go(3)} onBack={() => go(1)} />}
          {step === 'subscription' && <SubscriptionStep onBack={() => go(2)} />}
        </div>
      </main>
    </div>
  );
}

function StepNav({ onBack, nextLabel, busy, form }) {
  const { t } = useTranslation();
  return (
    <>
      {onBack && (
        <button type="button" className="lw-btn lw-btn-outline" onClick={onBack}>
          {t('trader.backStep')}
        </button>
      )}
      <span className="pt-spacer" />
      <button type="submit" form={form} className="lw-btn lw-btn-primary" aria-busy={busy || undefined}>
        {busy && <Spinner />} {nextLabel || t('trader.continue')}
      </button>
    </>
  );
}

function BusinessStep({ onNext }) {
  const { t } = useTranslation();
  const { myTrader, updateStorefront } = useMarketplace();
  const [f, setF] = useState({
    name: myTrader.name || '',
    bio: myTrader.bio || '',
    phone: myTrader.phone || '',
    callout: String(myTrader.callout || '').replace(/[^\d.]/g, '') || '60',
    logo: myTrader.logo || '',
  });
  const company = isCompany(myTrader);
  const [co, setCo] = useState({ ...emptyCompany(), ...(myTrader.company || {}) });
  const [errors, setErrors] = useState({});
  const [logoErr, setLogoErr] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    const errs = company ? Object.fromEntries(Object.entries(validateCompany(co)).map(([k, v]) => [`co-${k}`, v])) : {};
    if (!f.name.trim()) errs.name = 'Enter the name customers will see.';
    if (f.bio.trim().length < 40) errs.bio = 'Write at least 40 characters about what you do and where.';
    if (f.phone.replace(/\D/g, '').length < 10) errs.phone = 'Enter a UK phone number. It is shared only after a booking is locked.';
    if (!(Number(f.callout) >= 0) || f.callout === '') errs.callout = 'Enter your call-out fee, or 0 for free quotes.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(first.startsWith('co-') ? first : `ob-${first}`)?.focus();
      return;
    }
    const res = updateStorefront.silent({
      ...(company ? { company: normaliseCompany(co) } : {}),
      name: f.name.trim(),
      bio: f.bio.trim(),
      phone: f.phone.trim(),
      callout: Number(f.callout) === 0 ? 'Free Quote' : `£${Number(f.callout)}`,
      logo: f.logo,
    });
    if (!res.ok) {
      setErrors({ bio: res.error });
      document.getElementById('ob-bio')?.focus();
      return;
    }
    onNext();
  };

  return (
    <Panel title={t('trader.step.business')} description="How your business appears on your storefront and in search." footer={<StepNav form="ob-business" />}>
      <form id="ob-business" className="pt-form" onSubmit={submit} noValidate>
        <div className="tr-acct">
          <div className="pt-cell-title">
            <span>Account type</span>
            <strong>{ACCOUNT_TYPES[myTrader.accountType] || ACCOUNT_TYPES.sole_trader}</strong>
          </div>
          <p className="pt-muted pt-small" style={{ margin: 0 }}>
            {company ? 'Chosen at sign-up. Limited companies can add admins and engineers once live.' : 'Chosen at sign-up. Contact support to switch to a limited company account.'}
          </p>
        </div>
        {company && (
          <fieldset className="tr-fieldset">
            <legend className="pt-label">Company details</legend>
            <CompanyFields
              value={co}
              onChange={setCo}
              errors={Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith('co-')).map(([k, v]) => [k.slice(3), v]))}
            />
          </fieldset>
        )}
        <div className="tr-logo-row">
          <div className="tr-logo" aria-hidden={!f.logo}>
            {f.logo ? <img src={f.logo} alt="Company logo preview" width="72" height="72" /> : <span>{(f.name || 'LW').slice(0, 2).toUpperCase()}</span>}
          </div>
          <div className="pt-field" style={{ flex: 1 }}>
            <span className="pt-label">{t('trader.logo')} <span className="pt-label-opt">(optional)</span></span>
            <div className="pt-row">
              <label className="lw-btn lw-btn-outline tr-file">
                <UploadIcon size={16} /> {f.logo ? 'Replace logo' : 'Upload logo'}
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    try {
                      set('logo')(await downscaleImage(file, 320));
                      setLogoErr('');
                    } catch (err) {
                      setLogoErr(err.message);
                    }
                  }}
                />
              </label>
              {f.logo && (
                <button type="button" className="lw-btn pt-btn-ghost" onClick={() => set('logo')('')}>
                  Remove
                </button>
              )}
            </div>
            <div className={`pt-help ${logoErr ? 'is-error' : ''}`}>{logoErr || 'Square images work best. We resize it for you.'}</div>
          </div>
        </div>
        <Field label={t('trader.tradingName')} error={errors.name} htmlFor="ob-name">
          {(a) => <input {...a} className="lw-input" autoComplete="organization" value={f.name} onChange={(e) => set('name')(e.target.value)} aria-required="true" />}
        </Field>
        <Field label={t('trader.bio')} error={errors.bio} help={`${f.bio.trim().length} characters. Contact details are removed automatically.`} htmlFor="ob-bio">
          {(a) => <textarea {...a} className="lw-textarea" rows={4} value={f.bio} onChange={(e) => set('bio')(e.target.value)} aria-required="true" />}
        </Field>
        <div className="pt-form-row">
          <Field label={t('trader.phone')} error={errors.phone} htmlFor="ob-phone">
            {(a) => <input {...a} className="lw-input" type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={(e) => set('phone')(e.target.value)} aria-required="true" />}
          </Field>
          <Field label={t('trader.callout')} error={errors.callout} help="Shown on your listing. Enter 0 for free quotes." htmlFor="ob-callout">
            {(a) => <MoneyInput {...a} value={f.callout} onChange={set('callout')} />}
          </Field>
        </div>
      </form>
    </Panel>
  );
}

function TradesStep({ onNext, onBack }) {
  const { t } = useTranslation();
  const { myTrader, rawState, updateStorefront } = useMarketplace();
  const cats = liveCategories(rawState);
  const [categoryIds, setCats] = useState(myTrader.categoryIds || []);
  const [subs, setSubs] = useState(myTrader.subServices || []);
  const [base, setBase] = useState(myTrader.basePostcode || '');
  const [postcodes, setPostcodes] = useState(myTrader.postcodes || []);
  const [radius, setRadius] = useState(myTrader.radius || 10);
  const [errors, setErrors] = useState({});
  const subOptions = cats.filter((c) => categoryIds.includes(c.id)).flatMap((c) => c.subServices || []);

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!categoryIds.length) errs.cats = 'Choose at least one trade.';
    if (!FULL_POSTCODE.test(base.trim())) errs.base = 'Enter your full base postcode, like NW1 7HU.';
    if (!postcodes.length) errs.postcodes = 'Add at least one postcode district you cover.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(errs.cats ? 'ob-cats' : errs.base ? 'ob-base' : 'ob-postcodes')?.focus();
      return;
    }
    const outward = base.trim().toUpperCase().split(/\s+/)[0];
    const res = updateStorefront.silent({
      categoryIds,
      subServices: subs.filter((s) => subOptions.includes(s)),
      basePostcode: base.trim().toUpperCase(),
      area: `${rawState.city.split(',')[0]}, ${outward}`,
      postcodes: postcodes.includes(outward) ? postcodes : [outward, ...postcodes],
      radius,
    });
    if (res.ok) onNext();
  };

  return (
    <Panel title={t('trader.step.trades')} description="What you do and where. This decides which searches you appear in." footer={<StepNav form="ob-trades" onBack={onBack} />}>
      <form id="ob-trades" className="pt-form" onSubmit={submit} noValidate>
        <fieldset className="tr-fieldset" id="ob-cats" tabIndex={-1}>
          <legend className="pt-label">{t('trader.trades')}</legend>
          <CategoryChecklist categories={cats} value={categoryIds} onChange={setCats} />
          <div className={`pt-help ${errors.cats ? 'is-error' : ''}`}>{errors.cats || ''}</div>
        </fieldset>
        {subOptions.length > 0 && (
          <fieldset className="tr-fieldset">
            <legend className="pt-label">Services you offer <span className="pt-label-opt">(optional)</span></legend>
            <div className="tr-chips">
              {subOptions.map((s) => (
                <label key={s} className="tr-toggle">
                  <input type="checkbox" checked={subs.includes(s)} onChange={(e) => setSubs(e.target.checked ? [...subs, s] : subs.filter((x) => x !== s))} />
                  <span>{s}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="pt-form-row">
          <Field label={t('trader.basePostcode')} error={errors.base} help="Where you travel from. Never shown in full." htmlFor="ob-base">
            {(a) => <input {...a} className="lw-input" autoComplete="postal-code" placeholder="NW1 7HU" value={base} onChange={(e) => setBase(e.target.value)} aria-required="true" />}
          </Field>
          <div className="pt-field">
            <label htmlFor="ob-radius">
              {t('trader.radius')}: <span className="pt-num">{radius}</span> miles
            </label>
            <input id="ob-radius" type="range" className="tr-range" min="1" max="50" value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
            <div className="pt-help">1 to 50 miles from your base.</div>
          </div>
        </div>
        <PostcodeChips id="ob-postcodes" value={postcodes} onChange={setPostcodes} />
        {errors.postcodes && <div className="pt-help is-error" role="alert">{errors.postcodes}</div>}
      </form>
    </Panel>
  );
}

function CredentialsStep({ onNext, onBack }) {
  const { t } = useTranslation();
  const { myTrader, updateStorefront, uploadDocument } = useMarketplace();
  const { missing } = useRequiredDocs(myTrader);
  const [cert, setCert] = useState(myTrader.cert || '');
  const [insurance, setInsurance] = useState(myTrader.insurance || '');
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!cert.trim()) errs.cert = 'Enter your registration, like Gas Safe 594812 or NICEIC E74920.';
    if (!insurance.trim()) errs.insurance = 'Enter your cover, like £2M public liability with your insurer.';
    if (missing.length) errs.docs = `Still needed: ${missing.join(', ')}.`;
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(errs.cert ? 'ob-cert' : errs.insurance ? 'ob-ins' : 'ob-docs')?.focus();
      return;
    }
    const res = updateStorefront.silent({ cert: cert.trim(), insurance: insurance.trim() });
    if (res.ok) onNext();
  };

  return (
    <Panel title={t('trader.step.credentials')} description="Our team checks these before your Verified badge appears. You can start taking leads meanwhile." footer={<StepNav form="ob-creds" onBack={onBack} />}>
      <form id="ob-creds" className="pt-form" onSubmit={submit} noValidate>
        <div className="pt-form-row">
          <Field label={t('trader.cert')} error={errors.cert} htmlFor="ob-cert">
            {(a) => <input {...a} className="lw-input" placeholder="Gas Safe #594812" value={cert} onChange={(e) => setCert(e.target.value)} aria-required="true" />}
          </Field>
          <Field label={t('trader.insurance')} error={errors.insurance} htmlFor="ob-ins">
            {(a) => <input {...a} className="lw-input" placeholder="£5M public liability (AXA UK)" value={insurance} onChange={(e) => setInsurance(e.target.value)} aria-required="true" />}
          </Field>
        </div>
        <fieldset className="tr-fieldset" id="ob-docs" tabIndex={-1}>
          <legend className="pt-label">
            Documents for a {isCompany(myTrader) ? 'limited company' : 'sole trader'}
          </legend>
          <RequiredDocsChecklist
            trader={myTrader}
            onUpload={(doc) => {
              uploadDocument(doc);
              setErrors((p) => ({ ...p, docs: '' }));
            }}
          />
          <div className={`pt-help ${errors.docs ? 'is-error' : ''}`}>{errors.docs || 'PDF or photo. Files go to our verification team only.'}</div>
        </fieldset>
      </form>
    </Panel>
  );
}

function SubscriptionStep({ onBack }) {
  const { t } = useTranslation();
  const { rawState, currentUser, startSubscription } = useMarketplace();
  const navigate = useNavigate();
  const price = rawState.settings.subscriptionPrice;
  const [c, setC] = useState({ number: '', exp: '', cvc: '', name: currentUser.name, postcode: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, fmt) => (e) => setC((p) => ({ ...p, [k]: fmt ? fmt(e.target.value) : e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (c.number.replace(/\s/g, '').length !== 16) errs.number = 'Enter the 16-digit card number.';
    const [mm, yy] = c.exp.split('/').map(Number);
    if (!(mm >= 1 && mm <= 12 && yy >= 0)) errs.exp = 'Use MM/YY, like 08/28.';
    if (!/^\d{3,4}$/.test(c.cvc)) errs.cvc = '3 digits on the back.';
    if (!c.name.trim()) errs.name = 'Enter the name on the card.';
    if (!FULL_POSTCODE.test(c.postcode.trim())) errs.postcode = 'Enter the billing postcode.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`cc-${first}`)?.focus();
      return;
    }
    setBusy(true);
    setTimeout(() => {
      const res = startSubscription.silent({ number: c.number, exp: c.exp, cvc: c.cvc });
      setBusy(false);
      if (res.ok) navigate('/trader', { replace: true });
      else {
        setErrors({ form: res.error });
        document.getElementById('cc-number')?.focus();
      }
    }, 700);
  };

  return (
    <div className="tr-checkout">
      <Panel title={t('trader.step.subscription')} description="Secure card payment by Stripe. Cancel any time from Billing." footer={<StepNav form="ob-pay" onBack={onBack} busy={busy} nextLabel={`${t('trader.startSubscription')}, ${formatGBP(price)}`} />}>
        {errors.form && (
          <div className="pt-banner pt-banner--danger" role="alert">
            <div className="pt-banner-body">
              <strong>{errors.form}</strong>
            </div>
          </div>
        )}
        <form id="ob-pay" className="pt-form" onSubmit={submit} noValidate>
          <Field label={t('trader.cardNumber')} error={errors.number} help="Test cards: 4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 is declined." htmlFor="cc-number">
            {(a) => <input {...a} className="lw-input pt-num" autoComplete="cc-number" inputMode="numeric" placeholder="1234 1234 1234 1234" value={c.number} onChange={set('number', formatCardNumber)} aria-required="true" />}
          </Field>
          <div className="pt-form-row">
            <Field label={t('trader.expiry')} error={errors.exp} htmlFor="cc-exp">
              {(a) => <input {...a} className="lw-input pt-num" autoComplete="cc-exp" inputMode="numeric" placeholder="MM/YY" value={c.exp} onChange={set('exp', formatExpiry)} aria-required="true" />}
            </Field>
            <Field label={t('trader.cvc')} error={errors.cvc} htmlFor="cc-cvc">
              {(a) => <input {...a} className="lw-input pt-num" autoComplete="cc-csc" inputMode="numeric" maxLength={4} placeholder="123" value={c.cvc} onChange={set('cvc', (v) => v.replace(/\D/g, ''))} aria-required="true" />}
            </Field>
          </div>
          <div className="pt-form-row">
            <Field label={t('trader.nameOnCard')} error={errors.name} htmlFor="cc-name">
              {(a) => <input {...a} className="lw-input" autoComplete="cc-name" value={c.name} onChange={set('name')} aria-required="true" />}
            </Field>
            <Field label="Billing postcode" error={errors.postcode} htmlFor="cc-postcode">
              {(a) => <input {...a} className="lw-input" autoComplete="postal-code" placeholder="NW1 7HU" value={c.postcode} onChange={set('postcode')} aria-required="true" />}
            </Field>
          </div>
          <p className="pt-muted pt-small tr-secure">
            <LockIcon size={14} /> Card details go straight to Stripe. Local Workman never stores your full card number.
          </p>
        </form>
      </Panel>
      <aside className="pt-panel tr-summary" aria-label="Order summary">
        <div className="pt-panel-body">
          <h2 className="tr-summary-title">Local Workman Trader</h2>
          <p className="pt-muted" style={{ margin: '0 0 var(--space-md)' }}>Billed monthly from today.</p>
          <dl className="pt-proposal-lines tr-summary-lines">
            <dt>Monthly subscription</dt>
            <dd>{formatGBP(price - vatOf(price))}</dd>
            <dt>VAT at 20%</dt>
            <dd>{formatGBP(vatOf(price))}</dd>
            <dt className="pt-strong">Due today</dt>
            <dd className="pt-strong">{formatGBP(price)}</dd>
          </dl>
          <ul className="tr-ticks">
            {['Unlimited customer leads', 'No pay-per-lead fees or commission', 'Storefront, CRM pipeline and Klarna invoicing', 'VAT receipt every month'].map((x) => (
              <li key={x}>
                <CheckIcon size={16} /> {x}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
