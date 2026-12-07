import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '../../components/Icons';
import { LANGUAGE_OPTIONS } from '../../constants/i18n';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Dialog, Field, Switch, useUrlState } from '../../portal/ui';
import { UK_POSTCODE } from '../../utils/validators';
import { normalisePostcode } from './customerData';

const RADII = [1, 3, 5, 10, 25, 50];

/** One tab's content: a short heading line, then its controls. */
function Section({ id, title, description, children }) {
  return (
    <section className="cu-set" id={`set-${id}`} role="tabpanel" aria-labelledby={`set-tab-${id}`}>
      <div className="cu-set-head">
        <h2 id={`set-${id}-h`}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      <div className="cu-set-body">{children}</div>
    </section>
  );
}

function ProfileSection() {
  const { t } = useTranslation();
  const { currentUser, updateProfile } = useMarketplace();
  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!name.trim()) errs.name = 'Enter your name as traders will see it.';
    if (phone && phone.replace(/\D/g, '').length < 10) errs.phone = 'Enter a UK number, like 07700 900123.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = updateProfile.silent({ name, phone });
    if (res.ok) setSaved(true);
    else setErrors({ form: res.error });
  };

  return (
    <Section id="profile" title="Profile" description="Traders see your name. Your phone number is only shared once a booking is locked.">
      <form className="pt-form cu-set-form" onSubmit={submit} noValidate>
        <div className="pt-form-row">
          <Field label={t('auth.fullName')} error={errors.name} htmlFor="cs-name">
            {(a) => <input {...a} className="lw-input" autoComplete="name" placeholder="First and last name" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />}
          </Field>
          <Field label={t('auth.phone')} optional error={errors.phone} htmlFor="cs-phone">
            {(a) => <input {...a} className="lw-input" type="tel" autoComplete="tel" inputMode="tel" placeholder="07700 900123" value={phone} onChange={(e) => { setPhone(e.target.value); setSaved(false); }} />}
          </Field>
        </div>
        <Field label={t('auth.email')} help="Contact support to change the email you sign in with." htmlFor="cs-email">
          {(a) => <input {...a} className="lw-input" type="email" placeholder="you@example.co.uk" value={currentUser.email} readOnly />}
        </Field>
        {errors.form && <p className="pt-help is-error" role="alert">{errors.form}</p>}
        <div className="cu-set-actions">
          <button type="submit" className="lw-btn lw-btn-primary">{t('action.save')}</button>
          {saved && <span className="pt-help" role="status">Saved.</span>}
        </div>
      </form>
    </Section>
  );
}

const EMPTY_ADDR = { label: '', line: '', postcode: '' };

function AddressesSection() {
  const { t } = useTranslation();
  const { currentUser, saveAddresses } = useMarketplace();
  const addresses = currentUser.addresses || [];
  const [editing, setEditing] = useState(null); // { id?, label, line, postcode }
  const [errors, setErrors] = useState({});
  const [undo, setUndo] = useState(null);
  const undoTimer = useRef(null);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const persist = (list) => {
    // Exactly one default
    const hasDefault = list.some((a) => a.isDefault);
    saveAddresses(list.map((a, i) => ({ ...a, isDefault: hasDefault ? a.isDefault : i === 0 })));
  };

  const save = (e) => {
    e.preventDefault();
    const errs = {};
    if (!editing.label.trim()) errs.label = 'Name it, like Home or Office.';
    if (!editing.line.trim()) errs.line = 'Enter the street address.';
    if (!UK_POSTCODE.test(editing.postcode.trim())) errs.postcode = 'Enter a full UK postcode, like NW1 7HU.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`ca-${first}`)?.focus();
      return;
    }
    const clean = { ...editing, label: editing.label.trim(), line: editing.line.trim(), postcode: normalisePostcode(editing.postcode) };
    if (clean.id) persist(addresses.map((a) => (a.id === clean.id ? { ...a, ...clean } : a)));
    else persist([...addresses, { ...clean, id: `a${Date.now().toString(36)}`, isDefault: addresses.length === 0 }]);
    setEditing(null);
  };

  const remove = (addr) => {
    const before = addresses;
    persist(addresses.filter((a) => a.id !== addr.id));
    setUndo({ label: addr.label, before });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 8000);
  };

  const openNew = () => {
    setErrors({});
    setEditing({ ...EMPTY_ADDR });
  };

  return (
    <Section id="addresses" title="Saved addresses" description="Pick one when you request a quote. The default is preselected.">
      {undo && (
        <p className="cu-set-undo" role="status">
          Removed {undo.label}.{' '}
          <button type="button" className="cu-linkbtn" onClick={() => { saveAddresses(undo.before); setUndo(null); }}>
            Undo
          </button>
        </p>
      )}
      {addresses.length === 0 ? (
        <p className="cu-set-empty">No saved addresses yet. Save your home or business address to request quotes faster.</p>
      ) : (
        <div className="pt-table-wrap">
          <table className="cu-ledger cu-ledger--compact">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Address</th>
                <th scope="col">Postcode</th>
                <th scope="col" className="num"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {addresses.map((a) => (
                <tr key={a.id}>
                  <td>
                    <span className="pt-strong">{a.label}</span>
                    {a.isDefault && <span className="cu-ledger-sub">{t('customer.default')}</span>}
                  </td>
                  <td>{a.line}</td>
                  <td className="cu-nowrap">{a.postcode}</td>
                  <td className="num">
                    <span className="cu-set-rowactions">
                      {!a.isDefault && (
                        <button type="button" className="cu-linkbtn" onClick={() => persist(addresses.map((x) => ({ ...x, isDefault: x.id === a.id })))}>
                          {t('customer.makeDefault')}
                        </button>
                      )}
                      <button type="button" className="cu-linkbtn" aria-label={`Edit ${a.label}`} onClick={() => { setErrors({}); setEditing({ ...a }); }}>
                        Edit
                      </button>
                      <button type="button" className="cu-linkbtn cu-linkbtn--danger" aria-label={`Remove ${a.label}`} onClick={() => remove(a)}>
                        Remove
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="cu-set-actions">
        <button type="button" className="lw-btn lw-btn-outline" onClick={openNew}>
          <PlusIcon size={16} /> {t('customer.addAddress')}
        </button>
      </div>
      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit ${editing.label || 'address'}` : t('customer.addAddress')}
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setEditing(null)}>{t('action.cancel')}</button>
            <button type="submit" form="ca-form" className="lw-btn lw-btn-primary">{t('action.save')}</button>
          </>
        }
      >
        {editing && (
          <form id="ca-form" className="pt-form" onSubmit={save} noValidate>
            <Field label="Name" error={errors.label} htmlFor="ca-label">
              {(a) => <input {...a} className="lw-input" placeholder="Home, Office, Mum's flat" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} />}
            </Field>
            <Field label="Street address" error={errors.line} htmlFor="ca-line">
              {(a) => <input {...a} className="lw-input" autoComplete="street-address" placeholder="Flat 4, 22 Arlington Road, Camden" value={editing.line} onChange={(e) => setEditing({ ...editing, line: e.target.value })} />}
            </Field>
            <Field label="Postcode" error={errors.postcode} htmlFor="ca-postcode">
              {(a) => <input {...a} className="lw-input" autoComplete="postal-code" placeholder="NW1 7HU" value={editing.postcode} onChange={(e) => setEditing({ ...editing, postcode: e.target.value })} style={{ maxWidth: 200 }} />}
            </Field>
          </form>
        )}
      </Dialog>
    </Section>
  );
}

function NotificationsSection() {
  const { currentUser, updateProfile } = useMarketplace();
  const prefs = currentUser.notifyPrefs || { email: true, sms: true, push: true };
  const set = (k) => (v) => updateProfile({ notifyPrefs: { ...prefs, [k]: v } });
  const rows = [
    { k: 'email', title: 'Email', text: 'Quotes, invoices, receipts and dispute updates.' },
    { k: 'sms', title: 'Text message', text: 'Arrival reminders and urgent replies from your trader.' },
    { k: 'push', title: 'Browser and app alerts', text: 'New chat messages while you are signed in.' },
  ];
  return (
    <Section id="notifications" title="Notifications" description="Changes save as you switch them. Account and payment emails are always sent.">
      <ul className="cu-pref-list cu-set-form">
        {rows.map((r) => (
          <li key={r.k}>
            <div>
              <span className="pt-strong">{r.title}</span>
              <span className="pt-muted pt-small">{r.text}</span>
            </div>
            <Switch checked={prefs[r.k]} onChange={set(r.k)} label={<span className="visually-hidden">{r.title}</span>} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function LanguageSection() {
  const { t } = useTranslation();
  const { rawState, langCode, setLanguage, setCity, setRadius } = useMarketplace();
  const enabled = rawState.settings?.enabledLanguages || {};
  const options = LANGUAGE_OPTIONS.filter((o) => enabled[o.code] !== false || o.code === 'EN');
  const cities = rawState.ukLocations.filter((l) => l.active !== false);
  return (
    <Section id="language" title="Language and area" description="Arabic and Urdu switch the layout to right-to-left. Search and trader suggestions start from your default area.">
      <div className="pt-form cu-set-form">
        <fieldset className="pt-fieldset">
          <legend className="pt-label">{t('shell.language')}</legend>
          <div className="cu-lang">
            {options.map((o) => (
              <label key={o.code} className="pt-choice">
                <input type="radio" name="cs-lang" checked={langCode === o.code} onChange={() => setLanguage(o.code)} />
                <span className="pt-choice-body">
                  <strong>{o.label}</strong>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="pt-form-row">
          <Field label="Default area" htmlFor="cs-city">
            {(a) => (
              <select {...a} className="lw-select" value={rawState.city || ''} onChange={(e) => setCity(e.target.value)}>
                <option value="" disabled>Choose a town or city</option>
                {cities.map((c) => (
                  <option key={c.city} value={c.city}>{c.city}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Search radius" htmlFor="cs-radius" help="Traders further away still show when nobody closer fits.">
            {(a) => (
              <select {...a} className="lw-select" value={rawState.radius} onChange={(e) => setRadius(e.target.value)}>
                {RADII.map((r) => (
                  <option key={r} value={r}>{r} {r === 1 ? 'mile' : 'miles'}</option>
                ))}
              </select>
            )}
          </Field>
        </div>
      </div>
    </Section>
  );
}

function SecuritySection() {
  const { currentUser, updateProfile } = useMarketplace();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (f.current !== currentUser.password) errs.current = 'That is not your current password.';
    if (f.next.length < 8) errs.next = 'Use at least 8 characters.';
    else if (f.next === f.current) errs.next = 'Choose a password you have not used here.';
    if (f.confirm !== f.next) errs.confirm = 'The two new passwords do not match.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`sec-${first}`)?.focus();
      return;
    }
    const res = updateProfile.silent({ password: f.next });
    if (res.ok) {
      setSaved(true);
      setF({ current: '', next: '', confirm: '' });
    }
  };
  const input = (k, label, ac, placeholder, help) => (
    <Field label={label} error={errors[k]} help={help} htmlFor={`sec-${k}`}>
      {(a) => <input {...a} className="lw-input" type="password" autoComplete={ac} placeholder={placeholder} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setSaved(false); }} />}
    </Field>
  );
  return (
    <Section id="security" title="Password" description="You will stay signed in on this device.">
      <form className="pt-form cu-set-form" onSubmit={submit} noValidate>
        {input('current', 'Current password', 'current-password', 'Your current password')}
        <div className="pt-form-row">
          {input('next', 'New password', 'new-password', 'At least 8 characters')}
          {input('confirm', 'Repeat new password', 'new-password', 'Type it again')}
        </div>
        <div className="cu-set-actions">
          <button type="submit" className="lw-btn lw-btn-primary">Update password</button>
          {saved && <span className="pt-help" role="status">Password updated.</span>}
        </div>
      </form>
    </Section>
  );
}

const TABS = [
  { value: 'profile', label: 'Profile', Panel: ProfileSection },
  { value: 'addresses', label: 'Addresses', Panel: AddressesSection },
  { value: 'notifications', label: 'Notifications', Panel: NotificationsSection },
  { value: 'language', label: 'Language and area', Panel: LanguageSection },
  { value: 'security', label: 'Password', Panel: SecuritySection },
];

export default function CustomerSettings() {
  const { t } = useTranslation();
  const { currentUser } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'profile');
  const active = TABS.find((x) => x.value === tab) || TABS[0];
  const addressCount = currentUser.addresses?.length || 0;

  // Up/Down (and Left/Right) move between tabs, Home/End jump to the ends
  const onNavKey = (e) => {
    const i = TABS.indexOf(active);
    const next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (next == null) return;
    e.preventDefault();
    const target = TABS[(next + TABS.length) % TABS.length];
    setTab(target.value);
    document.getElementById(`set-tab-${target.value}`)?.focus();
  };

  return (
    <>
      <header className="cu-head">
        <div style={{ minWidth: 0 }}>
          <h1>{t('customer.settingsTitle')}</h1>
          <p>Your details, saved addresses, alerts and language.</p>
        </div>
        <p className="cu-head-aside">
          Signed in as <strong>{currentUser.email}</strong>
        </p>
      </header>
      <div className="cu-settings">
        <div className="cu-set-nav" role="tablist" aria-label="Settings" aria-orientation="vertical" onKeyDown={onNavKey}>
          {TABS.map(({ value, label }) => {
            const selected = value === active.value;
            return (
              <button
                key={value}
                id={`set-tab-${value}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`set-${value}`}
                tabIndex={selected ? 0 : -1}
                className="cu-set-tab"
                onClick={() => setTab(value)}
              >
                <span>{label}</span>
                {value === 'addresses' && addressCount > 0 && <span className="cu-set-tab-count">{addressCount}</span>}
              </button>
            );
          })}
        </div>
        <div className="cu-set-panel">
          <active.Panel key={active.value} />
        </div>
      </div>
    </>
  );
}
