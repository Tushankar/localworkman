// Omnichannel notification preferences (spec 4.6): categories × channels
// (Dashboard, WhatsApp, Email, SMS). A table on wide screens; each category
// stacks into its own block on phones.

import { useEffect, useId, useRef, useState } from 'react';
import {
  allChannelsPrefs,
  categoriesForRole,
  defaultNotificationPrefs,
  NOTIFY_CHANNELS,
  prefsFromLegacy,
} from '../constants/notificationChannels';
import '../styles/v2-discovery.css';

/** The user's saved matrix, falling back to their legacy toggles, then the defaults */
export const prefsForUser = (user) =>
  user?.notificationPrefs || (user?.notifyPrefs ? prefsFromLegacy(user.notifyPrefs) : defaultNotificationPrefs());

// Account and security notices always reach the dashboard
const LOCKED = { account: ['dashboard'] };
const isLocked = (cat, ch) => (LOCKED[cat] || []).includes(ch);

const fill = (value) => {
  const base = defaultNotificationPrefs();
  const v = value || base;
  return Object.fromEntries(Object.keys({ ...base, ...v }).map((k) => [k, { ...(base[k] || {}), ...(v[k] || {}) }]));
};

const rowAllOn = (row) => NOTIFY_CHANNELS.every((c) => row?.[c.key]);
const rowSomeOn = (row) => NOTIFY_CHANNELS.some((c) => row?.[c.key]);

function RowAllBox({ checked, indeterminate, disabled, onChange, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <label className="dv-np-check dv-np-check--all">
      <input ref={ref} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="dv-np-cell-label">All</span>
      <span className="visually-hidden"> channels for {label}</span>
    </label>
  );
}

export default function NotificationPrefsMatrix({ role = 'customer', value, onChange, disabled = false, compact = false }) {
  const uid = useId();
  const cats = categoriesForRole(role);
  const prefs = fill(value);
  const everyOn = cats.every((c) => rowAllOn(prefs[c.key]));

  const setCell = (cat, ch, on) => {
    if (isLocked(cat, ch)) return;
    onChange({ ...prefs, [cat]: { ...prefs[cat], [ch]: on } });
  };
  const setRow = (cat, on) =>
    onChange({
      ...prefs,
      [cat]: Object.fromEntries(NOTIFY_CHANNELS.map((c) => [c.key, on || isLocked(cat, c.key)])),
    });
  // Everything on; pressing again goes back to the recommended defaults
  const toggleAll = () => {
    if (everyOn) {
      const d = defaultNotificationPrefs();
      onChange({ ...prefs, ...Object.fromEntries(cats.map((c) => [c.key, d[c.key]])) });
    } else {
      const a = allChannelsPrefs();
      onChange({ ...prefs, ...Object.fromEntries(cats.map((c) => [c.key, a[c.key]])) });
    }
  };

  return (
    <div className={`dv-np ${compact ? 'is-compact' : ''}`}>
      <div className="dv-np-bar">
        <span className="dv-np-hint">Account and security notices always reach your dashboard.</span>
        <button
          type="button"
          className="lw-btn lw-btn-outline lw-btn-sm"
          aria-pressed={everyOn}
          title={everyOn ? 'Press again to go back to the recommended settings' : 'Send everything on every channel'}
          disabled={disabled}
          onClick={toggleAll}
        >
          All channels
        </button>
      </div>
      <table className="dv-np-table">
        <caption className="visually-hidden">Notification channels per category</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            {NOTIFY_CHANNELS.map((c) => (
              <th key={c.key} scope="col" className="dv-np-ch" title={c.help}>
                {c.label}
              </th>
            ))}
            <th scope="col" className="dv-np-ch">
              All
            </th>
          </tr>
        </thead>
        <tbody>
          {cats.map((cat) => {
            const row = prefs[cat.key] || {};
            const all = rowAllOn(row);
            return (
              <tr key={cat.key}>
                <th scope="row" className="dv-np-cat">
                  <span className="dv-np-cat-name" id={`${uid}-${cat.key}`}>
                    {cat.label}
                  </span>
                  {!compact && <span className="dv-np-cat-help">{cat.help}</span>}
                </th>
                {NOTIFY_CHANNELS.map((ch) => {
                  const locked = isLocked(cat.key, ch.key);
                  return (
                    <td key={ch.key} className="dv-np-td">
                      <label className="dv-np-check" title={locked ? 'Always on' : undefined}>
                        <input
                          type="checkbox"
                          checked={!!row[ch.key] || locked}
                          disabled={disabled || locked}
                          onChange={(e) => setCell(cat.key, ch.key, e.target.checked)}
                        />
                        <span className="dv-np-cell-label">{ch.label}</span>
                        <span className="visually-hidden"> for {cat.label}</span>
                      </label>
                    </td>
                  );
                })}
                <td className="dv-np-td dv-np-td--all">
                  <RowAllBox
                    checked={all}
                    indeterminate={!all && rowSomeOn(row)}
                    disabled={disabled}
                    label={cat.label}
                    onChange={(on) => setRow(cat.key, on)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Sign-up step: "All channels" (default) or "Choose per category", which
 * reveals the matrix. Calls onChange with the resulting notificationPrefs.
 */
export function NotifyChoice({ role = 'customer', value, onChange, name = 'notify-mode', className = '' }) {
  const [mode, setMode] = useState('all');
  const pick = (next) => {
    setMode(next);
    onChange(next === 'all' ? allChannelsPrefs() : defaultNotificationPrefs());
  };
  return (
    <fieldset className={`pt-fieldset dv-nc ${className}`}>
      <legend className="pt-label">How should we reach you?</legend>
      <div className="pt-choices pt-choices--row pt-choices--compact">
        <label className="pt-choice">
          <input type="radio" name={name} checked={mode === 'all'} onChange={() => pick('all')} />
          <span className="pt-choice-body">
            <strong>All channels</strong>
            <span>Dashboard, WhatsApp, email and SMS</span>
          </span>
        </label>
        <label className="pt-choice">
          <input type="radio" name={name} checked={mode === 'custom'} onChange={() => pick('custom')} />
          <span className="pt-choice-body">
            <strong>Choose per category</strong>
            <span>Pick channels for jobs, payments and more</span>
          </span>
        </label>
      </div>
      {mode === 'custom' && <NotificationPrefsMatrix role={role} value={value} onChange={onChange} compact />}
    </fieldset>
  );
}
