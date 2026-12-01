import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_OPTIONS } from '../../constants/i18n';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, TEAM_ROLES } from '../../services/marketplaceService';
import { Badge, Field, PageHead, Panel, Switch } from '../../portal/ui';

const DEFAULT_PREFS = { email: true, sms: true, push: true };

export default function TraderSettings() {
  const { t } = useTranslation();
  const { currentUser, myTrader, teamRole, rawState, langCode, setLanguage, updateProfile, showToast } = useMarketplace();
  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [prefs, setPrefs] = useState({ ...DEFAULT_PREFS, ...(currentUser.notifyPrefs || {}) });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const enabled = rawState.settings?.enabledLanguages || {};

  const saveAccount = () => {
    if (!name.trim()) {
      setErrors({ name: 'Enter your name.' });
      document.getElementById('ts-name')?.focus();
      return;
    }
    setErrors({});
    const res = updateProfile({ name, phone, notifyPrefs: prefs });
    if (res.ok) showToast('Account saved');
  };

  const savePassword = () => {
    const e = {};
    if (pw.current !== currentUser.password) e.current = 'That is not your current password.';
    if (pw.next.length < 8) e.next = 'Use at least 8 characters.';
    else if (pw.next !== pw.confirm) e.confirm = 'The two new passwords do not match.';
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`pw-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    const res = updateProfile({ password: pw.next });
    if (res.ok) {
      setPw({ current: '', next: '', confirm: '' });
      showToast('Password changed');
    }
  };

  return (
    <>
      <PageHead title={t('nav.settings')} description="Your login, how we reach you and the language of your portal." />
      <Panel title="Your business" actions={<Badge tone="info">{TEAM_ROLES[teamRole] || 'Owner'}</Badge>}>
        <dl className="pt-dl">
          <dt>Trading name</dt>
          <dd>{myTrader?.name}</dd>
          {myTrader?.company?.legalName && (
            <>
              <dt>Company</dt>
              <dd>{myTrader.company.legalName}</dd>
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
      <Panel
        title={t('trader.account')}
        footer={
          <button type="button" className="lw-btn lw-btn-primary" onClick={saveAccount}>
            {t('action.save')}
          </button>
        }
      >
        <div className="pt-form">
          <div className="pt-form-row">
            <Field label={t('auth.fullName')} error={errors.name} htmlFor="ts-name">
              {(a) => <input {...a} className="lw-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <Field label={t('auth.phone')} htmlFor="ts-phone">
              {(a) => <input {...a} className="lw-input" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
            </Field>
          </div>
          <Field label={t('auth.email')} help="Contact support to change your login email." htmlFor="ts-email">
            {(a) => <input {...a} className="lw-input" value={currentUser.email} readOnly />}
          </Field>
          <fieldset className="tr-fieldset">
            <legend className="pt-label">{t('trader.notifyPrefs')}</legend>
            <p className="pt-muted pt-small" style={{ margin: 0 }}>New leads, counter-offers, payments and billing alerts.</p>
            <ul className="tr-pref-list">
              <li>
                <div>
                  <span className="pt-strong">Email</span>
                  <span className="pt-muted pt-small">Quotes, counter-offers and billing alerts.</span>
                </div>
                <Switch label={<span className="visually-hidden">Email notifications</span>} checked={prefs.email} onChange={(v) => setPrefs({ ...prefs, email: v })} />
              </li>
              <li>
                <div>
                  <span className="pt-strong">Text message</span>
                  <span className="pt-muted pt-small">Urgent new leads and booking confirmations.</span>
                </div>
                <Switch label={<span className="visually-hidden">Text message notifications</span>} checked={prefs.sms} onChange={(v) => setPrefs({ ...prefs, sms: v })} />
              </li>
              <li>
                <div>
                  <span className="pt-strong">Mobile push</span>
                  <span className="pt-muted pt-small">Live messages while signed in.</span>
                </div>
                <Switch label={<span className="visually-hidden">Mobile push notifications</span>} checked={prefs.push} onChange={(v) => setPrefs({ ...prefs, push: v })} />
              </li>
            </ul>
          </fieldset>
        </div>
      </Panel>

      <Panel title={t('shell.language')} description="Applies straight away and is saved to your profile.">
        <fieldset className="pt-choices pt-choices--row pt-fieldset">
          <legend className="visually-hidden">{t('shell.language')}</legend>
          {LANGUAGE_OPTIONS.filter((o) => enabled[o.code] !== false || o.code === 'EN').map((o) => (
            <label key={o.code} className="pt-choice">
              <input type="radio" name="lang" checked={langCode === o.code} onChange={() => setLanguage(o.code)} />
              <span className="pt-choice-body">
                <strong>{o.label}</strong>
              </span>
            </label>
          ))}
        </fieldset>
      </Panel>

      <Panel
        title={t('trader.changePassword')}
        footer={
          <button type="button" className="lw-btn lw-btn-outline" onClick={savePassword}>
            {t('trader.changePassword')}
          </button>
        }
      >
        <div className="pt-form">
          <Field label="Current password" error={errors.current} htmlFor="pw-current">
            {(a) => <input {...a} className="lw-input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />}
          </Field>
          <div className="pt-form-row">
            <Field label="New password" error={errors.next} help="At least 8 characters." htmlFor="pw-next">
              {(a) => <input {...a} className="lw-input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />}
            </Field>
            <Field label="Confirm new password" error={errors.confirm} htmlFor="pw-confirm">
              {(a) => <input {...a} className="lw-input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />}
            </Field>
          </div>
        </div>
      </Panel>
    </>
  );
}
