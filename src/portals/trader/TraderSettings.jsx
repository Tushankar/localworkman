import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { I18N_DICT, LANGUAGE_OPTIONS } from '../../constants/i18n';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, hasTraderPermission, TEAM_ROLES } from '../../services/marketplaceService';
import { Field, PageHead, Panel, Switch } from '../../portal/ui';

const DEFAULT_PREFS = { email: true, sms: true, push: true };
// Clears the sticky top bar when a section is scrolled into view
const SECTION_OFFSET = 72;

export default function TraderSettings() {
  const { t } = useTranslation();
  const { currentUser, myTrader, teamRole, rawState, langCode, setLanguage, updateProfile, showToast } = useMarketplace();
  const initialPrefs = () => ({ ...DEFAULT_PREFS, ...(currentUser.notifyPrefs || {}) });
  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [prefs, setPrefs] = useState(initialPrefs);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [active, setActive] = useState('business');
  const enabled = rawState.settings?.enabledLanguages || {};
  const canStorefront = hasTraderPermission(currentUser, 'storefront');

  const sections = [
    { id: 'business', label: 'Your business' },
    { id: 'account', label: t('trader.account') },
    { id: 'notifications', label: t('trader.notifyPrefs') },
    { id: 'language', label: t('shell.language') },
    { id: 'password', label: 'Password' },
  ];

  // Mark the section nearest the top of the screen as current while scrolling
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const els = ['business', 'account', 'notifications', 'language', 'password'].map((id) => document.getElementById(`ts-sec-${id}`)).filter(Boolean);
    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id.replace('ts-sec-', ''));
      },
      { rootMargin: `-${SECTION_OFFSET}px 0px -60% 0px` }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const goTo = (id) => {
    const el = document.getElementById(`ts-sec-${id}`);
    if (!el) return;
    setActive(id);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const saveAccount = (e) => {
    e?.preventDefault();
    if (!name.trim()) {
      setErrors({ name: 'Enter your name.' });
      document.getElementById('ts-name')?.focus();
      return;
    }
    setErrors({});
    const res = updateProfile({ name, phone, notifyPrefs: prefs });
    if (res.ok) showToast('Account saved');
  };

  const discardAccount = () => {
    setName(currentUser.name);
    setPhone(currentUser.phone || '');
    setPrefs(initialPrefs());
    setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const savePassword = (e) => {
    e?.preventDefault();
    const errs = {};
    if (pw.current !== currentUser.password) errs.current = 'That is not your current password.';
    if (pw.next.length < 8) errs.next = 'Use at least 8 characters.';
    else if (pw.next !== pw.confirm) errs.confirm = 'The two new passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`pw-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    const res = updateProfile({ password: pw.next });
    if (res.ok) {
      setPw({ current: '', next: '', confirm: '' });
      showToast('Password changed');
    }
  };

  const channels = [
    { key: 'email', label: 'Email', note: 'Quotes, counter-offers and billing alerts.' },
    { key: 'sms', label: 'Text message', note: 'Urgent new leads and booking confirmations.' },
    { key: 'push', label: 'Mobile push', note: 'Live messages while signed in.' },
  ];

  const scrollGap = { scrollMarginTop: SECTION_OFFSET };

  return (
    <div className="tp tu-narrow">
      <PageHead title={t('nav.settings')} description="Your sign-in, contact details, how we reach you and the language of your portal." />

      <div className="tu-side-l">
        <nav className="tu-sticky" aria-label="Settings sections">
          <ul className="tu-secnav" style={{ padding: 0 }}>
            {sections.map((s) => (
              <li key={s.id}>
                <button type="button" aria-current={active === s.id ? 'true' : undefined} onClick={() => goTo(s.id)}>
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="tu-stack">
          <div id="ts-sec-business" style={scrollGap}>
            <Panel
              title="Your business"
              actions={
                canStorefront && (
                  <Link className="tu-link tu-small" to="/trader/storefront?tab=business">
                    Edit in Storefront
                  </Link>
                )
              }
            >
              <dl className="tu-dl is-light">
                <dt>Trading name</dt>
                <dd>{myTrader?.name}</dd>
                {myTrader?.company?.legalName && (
                  <>
                    <dt>Company</dt>
                    <dd>
                      {myTrader.company.legalName}
                      {myTrader.company.companyNumber ? `, ${myTrader.company.companyNumber}` : ''}
                    </dd>
                  </>
                )}
                <dt>Account type</dt>
                <dd>{ACCOUNT_TYPES[myTrader?.accountType] || ACCOUNT_TYPES.sole_trader}</dd>
                <dt>Your role</dt>
                <dd>
                  {TEAM_ROLES[teamRole] || 'Owner'}
                  {teamRole === 'engineer' ? ', assigned jobs only' : teamRole === 'admin' ? ', full access to the business' : ''}
                </dd>
              </dl>
            </Panel>
          </div>

          <div id="ts-sec-account" style={scrollGap}>
            <Panel
              title={t('trader.account')}
              footer={
                <>
                  <button type="button" className="lw-btn tu-btn-quiet" onClick={discardAccount}>
                    Discard
                  </button>
                  <button type="submit" form="ts-account-form" className="lw-btn lw-btn-primary">
                    {t('action.save')}
                  </button>
                </>
              }
            >
              <form id="ts-account-form" className="tu-form" onSubmit={saveAccount} noValidate>
                <div className="tu-form-2">
                  <Field label={t('auth.fullName')} error={errors.name} htmlFor="ts-name">
                    {(a) => <input {...a} className="lw-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
                  </Field>
                  <Field label={t('auth.phone')} htmlFor="ts-phone">
                    {(a) => <input {...a} className="lw-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
                  </Field>
                </div>
                <Field label={t('auth.email')} help="Contact support to change the email you sign in with." htmlFor="ts-email">
                  {(a) => <input {...a} className="lw-input" type="email" value={currentUser.email} readOnly />}
                </Field>

                <fieldset id="ts-sec-notifications" style={{ ...scrollGap, border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                  <legend className="pt-label" style={{ padding: 0, marginBottom: 6 }}>
                    Tell me about new leads and messages by
                  </legend>
                  {channels.map((c) => (
                    <div key={c.key} className="tu-switch-row">
                      <span style={{ display: 'grid' }}>
                        <span>{c.label}</span>
                        <span className="tu-small tu-faint">{c.note}</span>
                      </span>
                      <Switch label={<span className="visually-hidden">{c.label} notifications</span>} checked={prefs[c.key]} onChange={(v) => setPrefs({ ...prefs, [c.key]: v })} />
                    </div>
                  ))}
                </fieldset>
              </form>
            </Panel>
          </div>

          <div id="ts-sec-language" style={scrollGap}>
            <Panel title={t('shell.language')} actions={<span className="tu-small tu-faint">Applies straight away and is saved to your profile</span>}>
              <fieldset
                style={{
                  border: 0,
                  padding: 0,
                  margin: 0,
                  minWidth: 0,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))',
                  gap: 8,
                }}
              >
                <legend className="visually-hidden">Portal language</legend>
                {LANGUAGE_OPTIONS.filter((o) => enabled[o.code] !== false || o.code === 'EN').map((o) => (
                  <label key={o.code} className="tu-option">
                    <input type="radio" name="lang" value={o.code} checked={langCode === o.code} onChange={() => setLanguage(o.code)} />
                    <span lang={o.code.toLowerCase()} dir={I18N_DICT[o.code]?.rtl ? 'rtl' : 'ltr'}>
                      {o.label}
                    </span>
                  </label>
                ))}
              </fieldset>
            </Panel>
          </div>

          <div id="ts-sec-password" style={scrollGap}>
            <Panel title={t('trader.changePassword')}>
              <form className="tu-form" style={{ maxWidth: 420 }} onSubmit={savePassword} noValidate>
                <Field label="Current password" error={errors.current} htmlFor="pw-current">
                  {(a) => <input {...a} className="lw-input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />}
                </Field>
                <Field label="New password" error={errors.next} help="At least 8 characters." htmlFor="pw-next">
                  {(a) => <input {...a} className="lw-input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />}
                </Field>
                <Field label="Confirm new password" error={errors.confirm} htmlFor="pw-confirm">
                  {(a) => <input {...a} className="lw-input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />}
                </Field>
                <div>
                  <button type="submit" className="lw-btn lw-btn-outline">
                    Update password
                  </button>
                </div>
              </form>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
