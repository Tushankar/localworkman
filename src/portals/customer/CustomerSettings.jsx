import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EditIcon, PinIcon, PlusIcon, TrashIcon } from '../../components/Icons';
import { LANGUAGE_OPTIONS } from '../../constants/i18n';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Badge, Dialog, EmptyState, Field, PageHead, Panel, Switch, Tabs, useUrlState } from '../../portal/ui';
import { normalisePostcode, UK_POSTCODE } from './customerData';

const TABS = ['profile', 'addresses', 'notifications', 'language', 'security'];
const RADII = [1, 3, 5, 10, 25, 50];

function SavedNote({ at }) {
  if (!at) return <span className="pt-help" />;
  return (
    <span className="pt-help" role="status">
      Saved.
    </span>
  );
}

function ProfileTab() {
  const { t } = useTranslation();
  const { currentUser, updateProfile } = useMarketplace();
  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [errors, setErrors] = useState({});
  const [savedAt, setSavedAt] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!name.trim()) errs.name = 'Enter your name as traders will see it.';
    if (phone && phone.replace(/\D/g, '').length < 10) errs.phone = 'Enter a UK number, like 07700 900123.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = updateProfile.silent({ name, phone });
    if (res.ok) setSavedAt(Date.now());
    else setErrors({ form: res.error });
  };

  return (
    <Panel title="Profile" description="Traders see your name. Your phone number is only shared once a booking is locked.">
      <form className="pt-form" onSubmit={submit} noValidate style={{ maxWidth: 520 }}>
        <Field label={t('auth.fullName')} error={errors.name} htmlFor="cs-name">
          {(a) => <input {...a} className="lw-input" autoComplete="name" value={name} onChange={(e) => { setName(e.target.value); setSavedAt(null); }} />}
        </Field>
        <Field label={t('auth.email')} help="Contact support to change the email you sign in with." htmlFor="cs-email">
          {(a) => <input {...a} className="lw-input" type="email" value={currentUser.email} readOnly />}
        </Field>
        <Field label={t('auth.phone')} optional error={errors.phone} htmlFor="cs-phone">
          {(a) => <input {...a} className="lw-input" type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setSavedAt(null); }} />}
        </Field>
        {errors.form && <p className="pt-help is-error" role="alert">{errors.form}</p>}
        <div className="pt-row">
          <button type="submit" className="lw-btn lw-btn-primary">{t('action.save')}</button>
          <SavedNote at={savedAt} />
        </div>
      </form>
    </Panel>
  );
}

const EMPTY_ADDR = { label: '', line: '', postcode: '' };

function AddressesTab() {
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

  return (
    <Panel
      title="Saved addresses"
      description="Pick one when you request a quote. The default is preselected."
      flush
      actions={
        <button type="button" className="lw-btn lw-btn-outline" onClick={() => { setErrors({}); setEditing({ ...EMPTY_ADDR }); }}>
          <PlusIcon size={16} /> {t('customer.addAddress')}
        </button>
      }
    >
      {undo && (
        <div className="pt-toolbar" role="status">
          <span>Removed {undo.label}.</span>
          <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => { saveAddresses(undo.before); setUndo(null); }}>
            Undo
          </button>
        </div>
      )}
      {addresses.length === 0 ? (
        <EmptyState icon={PinIcon} title="No saved addresses" text="Save your home or business address to request quotes faster." />
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Address</th>
                <th scope="col">Postcode</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {addresses.map((a) => (
                <tr key={a.id}>
                  <td data-label="">
                    <span className="pt-row">
                      <span className="pt-strong">{a.label}</span>
                      {a.isDefault && <Badge tone="sch">{t('customer.default')}</Badge>}
                    </span>
                  </td>
                  <td data-label="Address">{a.line}</td>
                  <td data-label="Postcode">{a.postcode}</td>
                  <td data-label="" className="num">
                    <span className="pt-row" style={{ justifyContent: 'flex-end' }}>
                      {!a.isDefault && (
                        <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => persist(addresses.map((x) => ({ ...x, isDefault: x.id === a.id })))}>
                          {t('customer.makeDefault')}
                        </button>
                      )}
                      <button type="button" className="pt-iconbtn" aria-label={`Edit ${a.label}`} onClick={() => { setErrors({}); setEditing({ ...a }); }}>
                        <EditIcon size={16} />
                      </button>
                      <button type="button" className="pt-iconbtn" aria-label={`Remove ${a.label}`} onClick={() => remove(a)}>
                        <TrashIcon size={16} />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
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
              {(a) => <input {...a} className="lw-input" placeholder="Home" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} />}
            </Field>
            <Field label="Street address" error={errors.line} htmlFor="ca-line">
              {(a) => <input {...a} className="lw-input" autoComplete="street-address" value={editing.line} onChange={(e) => setEditing({ ...editing, line: e.target.value })} />}
            </Field>
            <Field label="Postcode" error={errors.postcode} htmlFor="ca-postcode">
              {(a) => <input {...a} className="lw-input" autoComplete="postal-code" placeholder="NW1 7HU" value={editing.postcode} onChange={(e) => setEditing({ ...editing, postcode: e.target.value })} style={{ maxWidth: 200 }} />}
            </Field>
          </form>
        )}
      </Dialog>
    </Panel>
  );
}

function NotificationsTab() {
  const { currentUser, updateProfile } = useMarketplace();
  const prefs = currentUser.notifyPrefs || { email: true, sms: true, push: true };
  const set = (k) => (v) => updateProfile({ notifyPrefs: { ...prefs, [k]: v } });
  const rows = [
    { k: 'email', title: 'Email', text: 'Quotes, invoices, receipts and dispute updates.' },
    { k: 'sms', title: 'Text message', text: 'Arrival reminders and urgent replies from your trader.' },
    { k: 'push', title: 'Browser and app alerts', text: 'New chat messages while you are signed in.' },
  ];
  return (
    <Panel title="Notifications" description="Changes save as you switch them. Account and payment emails are always sent.">
      <ul className="cu-pref-list">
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
    </Panel>
  );
}

function LanguageTab() {
  const { t } = useTranslation();
  const { rawState, langCode, setLanguage, setCity, setRadius } = useMarketplace();
  const enabled = rawState.settings?.enabledLanguages || {};
  const options = LANGUAGE_OPTIONS.filter((o) => enabled[o.code] !== false || o.code === 'EN');
  const cities = rawState.ukLocations.filter((l) => l.active !== false);
  return (
    <div className="pt-grid pt-grid--2">
      <Panel title={t('shell.language')} description="Arabic and Urdu switch the layout to right-to-left.">
        <fieldset className="pt-choices" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="visually-hidden">{t('shell.language')}</legend>
          {options.map((o) => (
            <label key={o.code} className="pt-choice">
              <input type="radio" name="cs-lang" checked={langCode === o.code} onChange={() => setLanguage(o.code)} />
              <span className="pt-choice-body">
                <strong>{o.label}</strong>
              </span>
            </label>
          ))}
        </fieldset>
      </Panel>
      <Panel title={t('shell.location')} description="Search and trader suggestions start from here.">
        <div className="pt-form">
          <Field label="Default area" htmlFor="cs-city">
            {(a) => (
              <select {...a} className="lw-select" value={rawState.city} onChange={(e) => setCity(e.target.value)}>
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
      </Panel>
    </div>
  );
}

function SecurityTab() {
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
  const input = (k, label, ac, help) => (
    <Field label={label} error={errors[k]} help={help} htmlFor={`sec-${k}`}>
      {(a) => <input {...a} className="lw-input" type="password" autoComplete={ac} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setSaved(false); }} />}
    </Field>
  );
  return (
    <Panel title="Password" description="You will stay signed in on this device.">
      <form className="pt-form" onSubmit={submit} noValidate style={{ maxWidth: 420 }}>
        {input('current', 'Current password', 'current-password')}
        {input('next', 'New password', 'new-password', 'At least 8 characters.')}
        {input('confirm', 'Repeat new password', 'new-password')}
        <div className="pt-row">
          <button type="submit" className="lw-btn lw-btn-primary">Update password</button>
          {saved && <span className="pt-help" role="status">Password updated.</span>}
        </div>
      </form>
    </Panel>
  );
}

export default function CustomerSettings() {
  const { t } = useTranslation();
  const [tab, setTab] = useUrlState('tab', 'profile');
  const current = TABS.includes(tab) ? tab : 'profile';
  return (
    <>
      <PageHead title={t('customer.settingsTitle')} description="Your details, saved addresses, alerts and language." />
      <Tabs label="Settings sections" value={current} onChange={setTab} tabs={TABS.map((k) => ({ value: k, label: t(`customer.tab.${k}`) }))} />
      {current === 'profile' && <ProfileTab />}
      {current === 'addresses' && <AddressesTab />}
      {current === 'notifications' && <NotificationsTab />}
      {current === 'language' && <LanguageTab />}
      {current === 'security' && <SecurityTab />}
    </>
  );
}
