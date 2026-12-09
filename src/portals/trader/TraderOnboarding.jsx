import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useLogo } from '../../utils/theme';
import { CheckIcon, LockIcon, UploadIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { liveCategories } from '../../services/categoryService';
import { ACCOUNT_TYPES, annualDiscountPct, effectiveSubscription, isCompany, planCharge, planPrice } from '../../services/marketplaceService';
import { latestPacketFor, packetStage } from '../../services/enterpriseService';
import { UK_POSTCODE } from '../../utils/validators';
import { formatGBP, vatOf } from '../../utils/formatters';
import { Banner, Field, MoneyInput, PageHead, Panel, Segmented, Spinner, useUrlState } from '../../portal/ui';
import { LanguageSwitcher } from '../../portal/shell/TopbarControls';
import {
  CategoryChecklist,
  CompanyFields,
  downscaleImage,
  emptyCompany,
  normaliseCompany,
  validateCompany,
  formatCardNumber,
  formatExpiry,
  PostcodeChips,
} from './common';
import VerificationForm from './VerificationForm';

const STEPS = ['business', 'trades', 'credentials', 'subscription'];

// Bare fieldset: the group and its legend without the browser's box
const FIELDSET = { border: 0, margin: 0, padding: 0, minWidth: 0, display: 'grid', gap: 8 };

export default function TraderOnboarding() {
  const logoImg = useLogo();
  const { t } = useTranslation();
  const { myTrader, rawState, logout } = useMarketplace();
  const [step, setStep] = useUrlState('step', 'business');
  const idx = Math.max(0, STEPS.indexOf(step));

  if (!myTrader) return <Navigate to="/login" replace />;
  if (effectiveSubscription(myTrader, rawState.settings) !== 'incomplete') return <Navigate to="/trader" replace />;

  const go = (i) => setStep(STEPS[Math.min(STEPS.length - 1, Math.max(0, i))]);

  return (
    <div className="pt-app" style={{ background: 'var(--color-paper-2)' }}>
      {/* Own slim top bar: no portal shell until the account is live */}
      <header
        className="tp"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          height: 64,
          padding: '0 clamp(16px, 4vw, 24px)',
          borderBottom: '1px solid var(--color-rule)',
          background: 'var(--color-paper)',
        }}
      >
        <Link to="/" aria-label="Local Workman home" style={{ display: 'inline-flex', borderRadius: 'var(--radius-sm)' }}>
          <img src={logoImg} alt="" width="172" height="36" style={{ display: 'block', width: 172, height: 'auto' }} />
        </Link>
        <div className="tu-row">
          <LanguageSwitcher compact />
          {/* Each finished step is saved on Continue; this signs out and onboarding resumes at the next sign-in */}
          <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={logout}>
            Save and finish later
          </button>
        </div>
      </header>

      <main id="pt-main" className="tp" style={{ width: '100%', maxWidth: 1080, margin: '0 auto', padding: '28px clamp(16px, 4vw, 24px) 40px', gap: 20 }}>
        <PageHead
          title={t('trader.onboarding.title')}
          description={`Step ${idx + 1} of ${STEPS.length}. Your listing goes live in search as soon as the subscription starts.`}
        />
        <ol className="tu-ob-steps" aria-label="Setup progress">
          {STEPS.map((s, i) => (
            <li key={s} className={i < idx ? 'is-done' : i === idx ? 'is-now' : undefined} aria-current={i === idx ? 'step' : undefined}>
              {t(`trader.step.${s}`)}
            </li>
          ))}
        </ol>
        {step === 'business' && <BusinessStep onNext={() => go(1)} />}
        {step === 'trades' && <TradesStep onNext={() => go(2)} onBack={() => go(0)} />}
        {step === 'credentials' && <CredentialsStep onNext={() => go(3)} onBack={() => go(1)} />}
        {step === 'subscription' && <SubscriptionStep onBack={() => go(2)} />}
      </main>
    </div>
  );
}

/** Step footer: Back on the left, the step's one primary action on the right */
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
  const fileRef = useRef(null);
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
      <form id="ob-business" className="tu-form" onSubmit={submit} noValidate>
        <dl className="tu-dl">
          <dt>Account type</dt>
          <dd>
            {ACCOUNT_TYPES[myTrader.accountType] || ACCOUNT_TYPES.sole_trader}
            <span className="tu-small tu-faint" style={{ display: 'block', fontWeight: 400 }}>
              {company ? 'Chosen at sign-up. Limited companies can add admins and engineers once live.' : 'Chosen at sign-up. Contact support to switch to a limited company account.'}
            </span>
          </dd>
        </dl>
        {company && (
          <fieldset style={FIELDSET}>
            <legend className="pt-label" style={{ marginBottom: 8 }}>
              Company details
            </legend>
            <CompanyFields
              value={co}
              onChange={setCo}
              errors={Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith('co-')).map(([k, v]) => [k.slice(3), v]))}
            />
          </fieldset>
        )}
        <div className="tu-drop" style={{ flexWrap: 'wrap' }}>
          <div className="tu-logo-box" aria-hidden={!f.logo}>
            {f.logo ? <img src={f.logo} alt="Company logo preview" width="64" height="64" /> : (f.name || 'LW').slice(0, 2).toUpperCase()}
          </div>
          <div style={{ display: 'grid', gap: 2, flex: 1, minWidth: 160 }}>
            <span className="tu-strong">
              {t('trader.logo')} <span className="pt-label-opt">(optional)</span>
            </span>
            <span className={`tu-small ${logoErr ? 'tu-danger' : 'tu-faint'}`} role={logoErr ? 'alert' : undefined}>
              {logoErr || 'Square images work best. We resize it for you.'}
            </span>
          </div>
          <div className="tu-row">
            {f.logo && (
              <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={() => set('logo')('')}>
                Remove
              </button>
            )}
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => fileRef.current?.click()}>
              <UploadIcon size={14} /> {f.logo ? 'Replace logo' : 'Upload logo'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="visually-hidden"
              tabIndex={-1}
              aria-hidden="true"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  set('logo')(await downscaleImage(file, 320));
                  setLogoErr('');
                } catch (err) {
                  setLogoErr(err.message);
                }
              }}
            />
          </div>
        </div>
        <Field label={t('trader.tradingName')} error={errors.name} htmlFor="ob-name">
          {(a) => <input {...a} className="lw-input" autoComplete="organization" value={f.name} onChange={(e) => set('name')(e.target.value)} aria-required="true" />}
        </Field>
        <Field label={t('trader.bio')} error={errors.bio} help={`${f.bio.trim().length} characters. Contact details are removed automatically.`} htmlFor="ob-bio">
          {(a) => <textarea {...a} className="lw-textarea" rows={5} style={{ minHeight: 132 }} value={f.bio} onChange={(e) => set('bio')(e.target.value)} aria-required="true" />}
        </Field>
        <div className="tu-form-2">
          <Field label={t('trader.phone')} error={errors.phone} help="Shared only after a customer locks a booking." htmlFor="ob-phone">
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
    if (!UK_POSTCODE.test(base.trim())) errs.base = 'Enter your full base postcode, like NW1 7HU.';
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
      <form id="ob-trades" className="tu-form" onSubmit={submit} noValidate>
        <fieldset style={FIELDSET} id="ob-cats" tabIndex={-1} aria-describedby="ob-cats-help">
          <legend className="pt-label" style={{ marginBottom: 8 }}>
            {t('trader.trades')}
          </legend>
          <CategoryChecklist categories={cats} value={categoryIds} onChange={setCats} />
          <div id="ob-cats-help" className={`pt-help ${errors.cats ? 'is-error' : ''}`}>
            {errors.cats || ''}
          </div>
        </fieldset>
        {subOptions.length > 0 && (
          <fieldset style={FIELDSET}>
            <legend className="pt-label" style={{ marginBottom: 8 }}>
              Services you offer <span className="pt-label-opt">(optional)</span>
            </legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {subOptions.map((s) => (
                <label key={s} className="tu-option">
                  <input type="checkbox" checked={subs.includes(s)} onChange={(e) => setSubs(e.target.checked ? [...subs, s] : subs.filter((x) => x !== s))} />
                  <span>{s}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="tu-form-2">
          <Field label={t('trader.basePostcode')} error={errors.base} help="Where you travel from. Never shown in full." htmlFor="ob-base">
            {(a) => <input {...a} className="lw-input" autoComplete="postal-code" placeholder="NW1 7HU" value={base} onChange={(e) => setBase(e.target.value)} aria-required="true" />}
          </Field>
          <div className="pt-field">
            <label htmlFor="ob-radius">{t('trader.radius')}</label>
            <div className="tu-row" style={{ gap: 12, minHeight: 36 }}>
              <input
                id="ob-radius"
                type="range"
                min="1"
                max="50"
                aria-describedby="ob-radius-help"
                style={{ flex: 1, minWidth: 0, margin: 0, accentColor: 'var(--color-accent-fill)', cursor: 'pointer' }}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
              />
              <output htmlFor="ob-radius" className="tu-num tu-strong" style={{ minWidth: 72, textAlign: 'end' }}>
                {radius} miles
              </output>
            </div>
            <div id="ob-radius-help" className="pt-help">
              1 to 50 miles from your base.
            </div>
          </div>
        </div>
        <PostcodeChips id="ob-postcodes" value={postcodes} onChange={setPostcodes} error={errors.postcodes} />
      </form>
    </Panel>
  );
}

function CredentialsStep({ onNext, onBack }) {
  const { t } = useTranslation();
  const { myTrader, rawState, submitVerification, showToast } = useMarketplace();
  const packet = latestPacketFor(rawState, myTrader.id);
  const stage = packetStage(packet);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [round, setRound] = useState(0);
  const flags = stage === 'ai_flagged' ? packet.aiScreeningResult?.flags || [] : [];

  const submit = (fields) => {
    setSubmitting(true);
    setError('');
    setTimeout(() => {
      const res = submitVerification.silent(fields);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.result.status === 'AI_PASSED') {
        showToast('AI screening passed. A verification officer will review your documents.');
        onNext();
      } else {
        setRound((r) => r + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 600);
  };

  // Already with the team (or approved): nothing to edit here
  if (stage === 'queued' || stage === 'verified') {
    return (
      <Panel title={t('trader.step.credentials')} footer={<StepNav onBack={onBack} form="ob-creds-done" />}>
        <form id="ob-creds-done" onSubmit={(e) => {
            e.preventDefault();
            onNext();
          }}>
          <Banner tone={stage === 'verified' ? 'ok' : 'info'} title={stage === 'verified' ? 'Your documents are verified' : `${packet.id} passed AI screening`}>
            {stage === 'verified' ? 'Your Verified badge is live.' : 'A verification officer will review it, usually within 2 working days. You can carry on meanwhile.'}
          </Banner>
        </form>
      </Panel>
    );
  }

  return (
    <div className="tu-stack">
      {flags.length > 0 && (
        <Banner tone="warn" title={`AI screening flagged ${flags.length} issue${flags.length === 1 ? '' : 's'}`}>
          Fix the marked sections and resubmit, or skip for now and finish this from Verification later.
        </Banner>
      )}
      <Panel
        flush
        title={t('trader.step.credentials')}
        description="AI screening checks your documents straight away, then a verification officer approves them. You appear in search once both levels pass."
      >
        <VerificationForm
          key={`${packet?.id || 'new'}-${round}`}
          idPrefix="ob-vf"
          accountType={myTrader.accountType}
          initial={packet}
          company={myTrader.company}
          flags={flags}
          onSubmit={submit}
          submitting={submitting}
          error={error}
          submitLabel={packet ? 'Resubmit for verification' : 'Submit for verification'}
          leading={
            <button type="button" className="lw-btn lw-btn-outline" onClick={onBack}>
              {t('trader.backStep')}
            </button>
          }
          trailing={
            <button type="button" className="lw-btn pt-btn-ghost" onClick={onNext}>
              Skip for now
            </button>
          }
        />
      </Panel>
    </div>
  );
}

function SubscriptionStep({ onBack }) {
  const { t } = useTranslation();
  const { rawState, currentUser, myTrader, startSubscription } = useMarketplace();
  const navigate = useNavigate();
  // ?billing=annual arrives from the pricing page toggle
  const [billing, setBilling] = useUrlState('billing', 'monthly');
  const yearly = billing === 'annual';
  const monthly = planPrice(rawState, myTrader);
  const price = planCharge(rawState, myTrader, yearly ? 'year' : 'month');
  const discount = annualDiscountPct(rawState);
  const planName = isCompany(myTrader) ? 'Company plan' : 'Individual plan';
  const [c, setC] = useState({ number: '', exp: '', cvc: '', name: currentUser.name, postcode: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, fmt) => (e) => setC((p) => ({ ...p, [k]: fmt ? fmt(e.target.value) : e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    // Checked in the order the fields appear, so focus lands on the first one to fix
    const errs = {};
    if (!c.name.trim()) errs.name = 'Enter the name on the card.';
    if (c.number.replace(/\s/g, '').length !== 16) errs.number = 'Enter the 16-digit card number.';
    const [mm, yy] = c.exp.split('/').map(Number);
    if (!(mm >= 1 && mm <= 12 && yy >= 0)) errs.exp = 'Use MM/YY, like 08/28.';
    if (!/^\d{3,4}$/.test(c.cvc)) errs.cvc = '3 digits on the back.';
    if (!UK_POSTCODE.test(c.postcode.trim())) errs.postcode = 'Enter the billing postcode.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`cc-${first}`)?.focus();
      return;
    }
    setBusy(true);
    setTimeout(() => {
      const res = startSubscription.silent({ number: c.number, exp: c.exp, cvc: c.cvc, interval: yearly ? 'year' : 'month' });
      setBusy(false);
      if (res.ok) navigate('/trader', { replace: true });
      else {
        setErrors({ form: res.error });
        document.getElementById('cc-number')?.focus();
      }
    }, 700);
  };

  return (
    <div className="tu-main tu-main--keep">
      <Panel
        title="Payment details"
        description="Card payments are handled by Stripe."
        footer={<StepNav form="ob-pay" onBack={onBack} busy={busy} nextLabel={`${t('trader.startSubscription')}, ${formatGBP(price)}`} />}
      >
        <form id="ob-pay" className="tu-form" onSubmit={submit} noValidate>
          {errors.form && <Banner tone="danger" title={errors.form} />}
          <Field label={t('trader.nameOnCard')} error={errors.name} htmlFor="cc-name">
            {(a) => <input {...a} className="lw-input" autoComplete="cc-name" value={c.name} onChange={set('name')} aria-required="true" />}
          </Field>
          <Field label={t('trader.cardNumber')} error={errors.number} help="Test cards: 4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 is declined." htmlFor="cc-number">
            {(a) => <input {...a} className="lw-input tu-num" autoComplete="cc-number" inputMode="numeric" placeholder="1234 1234 1234 1234" value={c.number} onChange={set('number', formatCardNumber)} aria-required="true" />}
          </Field>
          <div className="tu-form-2">
            <Field label={t('trader.expiry')} error={errors.exp} htmlFor="cc-exp">
              {(a) => <input {...a} className="lw-input tu-num" autoComplete="cc-exp" inputMode="numeric" placeholder="MM/YY" value={c.exp} onChange={set('exp', formatExpiry)} aria-required="true" />}
            </Field>
            <Field label={t('trader.cvc')} error={errors.cvc} htmlFor="cc-cvc">
              {(a) => (
                <input {...a} className="lw-input tu-num" autoComplete="cc-csc" inputMode="numeric" maxLength={4} placeholder="3 digits" value={c.cvc} onChange={set('cvc', (v) => v.replace(/\D/g, ''))} aria-required="true" />
              )}
            </Field>
            <Field label="Billing postcode" error={errors.postcode} htmlFor="cc-postcode">
              {(a) => <input {...a} className="lw-input" autoComplete="postal-code" placeholder="NW1 7HU" value={c.postcode} onChange={set('postcode')} aria-required="true" />}
            </Field>
          </div>
          <p className="tu-small tu-faint" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
            <LockIcon size={14} /> Card details go straight to Stripe. Local Workman never stores your full card number.
          </p>
        </form>
      </Panel>

      <aside className="pt-panel" aria-labelledby="ob-sum">
        <div className="pt-panel-head">
          <div style={{ minWidth: 0 }}>
            <h2 id="ob-sum">Order summary</h2>
            <p>Local Workman {planName}, billed {yearly ? 'annually' : 'monthly'} from today.</p>
          </div>
        </div>
        <div className="pt-panel-body" style={{ display: 'grid', gap: 16 }}>
          <Segmented
            label="Billing period"
            value={billing}
            onChange={setBilling}
            options={[
              { value: 'monthly', label: `Monthly, ${formatGBP(monthly)}` },
              { value: 'annual', label: `Annual, save ${discount}%` },
            ]}
          />
          <div className="tu-totals">
            <div>
              <span>{planName}, {yearly ? '12 months' : 'monthly'}</span>
              <span>{formatGBP(price - vatOf(price))}</span>
            </div>
            <div>
              <span>VAT at 20%</span>
              <span>{formatGBP(vatOf(price))}</span>
            </div>
            <div className="tu-grand">
              <span>Due today</span>
              <span>{formatGBP(price)}</span>
            </div>
          </div>
          <ul className="tu-ticks">
            {[...(isCompany(myTrader) ? ['Team seats, workforce dispatch and company chat'] : []), 'Unlimited customer leads', 'No pay-per-lead fees or commission', 'Storefront, CRM pipeline and Klarna invoicing', yearly ? 'One VAT receipt for the year' : 'A VAT receipt every month'].map((x) => (
              <li key={x}>
                <CheckIcon size={16} /> <span>{x}</span>
              </li>
            ))}
          </ul>
          <p className="tu-small tu-faint" style={{ margin: 0 }}>
            {yearly ? `Renews yearly at ${formatGBP(price)} (${formatGBP(Math.round((price / 12) * 100) / 100)} a month). Switch to monthly any time from Billing.` : 'Renews monthly. Cancel any time from Billing.'}
          </p>
        </div>
      </aside>
    </div>
  );
}
