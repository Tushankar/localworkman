// Trader-portal helpers shared by the trader screens only.

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, FileIcon, UploadIcon, XIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { COMPANY_NUMBER_RE, effectiveSubscription, graceDaysLeft, REQUIRED_DOCS, teamMembers, VAT_NUMBER_RE } from '../../services/marketplaceService';
import { groupCategories } from '../../services/categoryService';
import { fmtDate } from '../../utils/time';
import { Badge, Banner, Field } from '../../portal/ui';

export const OUTWARD_CODE = /^[A-Z]{1,2}\d[A-Z\d]?$/;
export const FULL_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

/** Jobs belonging to the signed-in trader, newest activity first */
export function useTraderJobs() {
  const { myJobs } = useMarketplace();
  return useMemo(() => [...myJobs].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)), [myJobs]);
}

/** Active people on the signed-in trader's account */
export function useTeam() {
  const { rawState, myTrader } = useMarketplace();
  return useMemo(() => (myTrader ? teamMembers(rawState, myTrader.id).filter((u) => u.status === 'active') : []), [rawState, myTrader]);
}

export const isCompany = (trader) => trader?.accountType === 'company';

/** Resize an image file to a JPEG data URL no wider/taller than `max` px */
export function downscaleImage(file, max = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Choose a JPG, PNG or WebP image.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('That file could not be read.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That image could not be opened.'));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * Arrival windows are free text ("Tomorrow, 09:00", "Thu 14 Oct, 09:00",
 * "Friday, 10:00 – 12:00"). Parse what we can, relative to `from`.
 * Returns a Date or null when the date cannot be read.
 */
export function parseArrival(text, from = new Date()) {
  const s = String(text || '').toLowerCase();
  const base = new Date(from);
  base.setHours(0, 0, 0, 0);
  let date = null;
  if (/\btoday\b/.test(s)) date = new Date(base);
  else if (/\btomorrow\b/.test(s)) {
    date = new Date(base);
    date.setDate(date.getDate() + 1);
  } else {
    const dm = s.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/);
    if (dm) {
      date = new Date(base.getFullYear(), MONTHS.indexOf(dm[2]), Number(dm[1]));
      if (date < base) date.setFullYear(date.getFullYear() + 1);
    } else {
      const wd = WEEKDAYS.findIndex((d) => s.includes(d) || new RegExp(`\\b${d.slice(0, 3)}\\b`).test(s));
      if (wd >= 0) {
        date = new Date(base);
        const diff = (wd - base.getDay() + 7) % 7;
        date.setDate(date.getDate() + diff);
      }
    }
  }
  if (!date) return null;
  const tm = s.match(/\b(\d{1,2}):(\d{2})\b/);
  if (tm) date.setHours(Number(tm[1]), Number(tm[2]));
  return date;
}

export const formatCardNumber = (v) =>
  v
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

export const formatExpiry = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

/** Add/remove UK outward codes (NW1, SE25) as chips */
export function PostcodeChips({ value = [], onChange, id, error: externalError }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const shownError = error || externalError;
  const add = () => {
    const codes = draft
      .toUpperCase()
      .split(/[\s,]+/)
      .filter(Boolean);
    if (!codes.length) return;
    const bad = codes.find((c) => !OUTWARD_CODE.test(c));
    if (bad) {
      setError(`“${bad}” is not a UK postcode district. Use the first half, like NW1 or SE25.`);
      return;
    }
    onChange([...new Set([...value, ...codes])]);
    setDraft('');
    setError('');
  };
  return (
    <div className="pt-field">
      <label htmlFor={id}>{t('trader.servicePostcodes')}</label>
      <div className="tr-chips">
        {value.map((c) => (
          <span key={c} className="tr-chip">
            {c}
            <button type="button" aria-label={`Remove ${c}`} onClick={() => onChange(value.filter((x) => x !== c))}>
              <XIcon size={12} />
            </button>
          </span>
        ))}
      </div>
      <div className="pt-row" style={{ flexWrap: 'nowrap' }}>
        <input
          id={id}
          className="lw-input"
          placeholder="NW1, NW3"
          value={draft}
          aria-invalid={shownError ? 'true' : undefined}
          aria-describedby={`${id}-help`}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="lw-btn lw-btn-outline" onClick={add}>
          {t('trader.add')}
        </button>
      </div>
      <div id={`${id}-help`} className={`pt-help ${shownError ? 'is-error' : ''}`}>
        {shownError || 'The districts you cover. Customers searching there will see you.'}
      </div>
    </div>
  );
}

/** Multi-select of active trade categories (the emoji icons are never shown) */
/**
 * Trade picker over the admin taxonomy: grouped, searchable, selected trades
 * pinned on top. `categories` is the live list (see categoryService.liveCategories).
 */
export function CategoryChecklist({ value = [], onChange, categories }) {
  const { rawState } = useMarketplace();
  const [q, setQ] = useState('');
  const toggle = (id, on) => onChange(on ? [...value, id] : value.filter((x) => x !== id));
  const term = q.trim().toLowerCase();
  const matches = term
    ? categories.filter((c) => [c.name, ...(c.subServices || [])].join(' ').toLowerCase().includes(term))
    : categories;
  const groups = groupCategories(rawState, matches);
  const selected = value.map((id) => categories.find((c) => c.id === id)).filter(Boolean);

  return (
    <div className="pt-stack" style={{ gap: 'var(--space-sm)' }}>
      {selected.length > 0 && (
        <div className="ad-chips" aria-label="Selected trades">
          {selected.map((c) => (
            <span key={c.id} className="ad-chip">
              {c.name}
              <button type="button" className="ad-chip-x" aria-label={`Remove ${c.name}`} onClick={() => toggle(c.id, false)}>
                <XIcon size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        type="search"
        className="lw-input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={`Search ${categories.length} trades, e.g. roofer or boiler`}
        aria-label="Search trades"
      />
      {groups.length === 0 && <p className="pt-muted pt-small" style={{ margin: 0 }}>No trades match “{q}”.</p>}
      {groups.map(({ group, categories: cats }) => (
        <fieldset key={group.id} style={{ border: 0, margin: 0, padding: 0 }}>
          <legend className="pt-small" style={{ fontWeight: 600, marginBottom: 'var(--space-2xs)', color: 'var(--color-ink-2)' }}>
            {group.name}
          </legend>
          <div className="pt-choices pt-choices--row">
            {cats.map((c) => (
              <label key={c.id} className="pt-choice">
                <input type="checkbox" checked={value.includes(c.id)} onChange={(e) => toggle(c.id, e.target.checked)} />
                <span className="pt-choice-body">
                  <strong>{c.name}</strong>
                  <span>{(c.subServices || []).slice(0, 3).join(', ')}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** <option>s grouped by category group, for single-trade selects */
export function CategoryOptions({ categories }) {
  const { rawState } = useMarketplace();
  return groupCategories(rawState, categories).map(({ group, categories: cats }) => (
    <optgroup key={group.id} label={group.name}>
      {cats.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </optgroup>
  ));
}

export const SUB_TONE = { active: 'ok', past_due: 'warn', paused: 'danger', incomplete: 'neutral', canceled: 'off' };
export const KYC_TONE = { verified: 'ok', pending: 'warn', rejected: 'danger' };
export const DOC_TONE = { approved: 'ok', pending: 'warn', rejected: 'danger' };

export function SubBadge({ status }) {
  const { t } = useTranslation();
  return <Badge tone={SUB_TONE[status] || 'neutral'}>{t(`trader.sub.${status}`, status)}</Badge>;
}

/** Account-state banners: verification and subscription health */
export function TraderStatusBanners({ showBillingLinks = true }) {
  const { t } = useTranslation();
  const { myTrader, rawState, canManageBusiness } = useMarketplace();
  if (!myTrader || !canManageBusiness) return null;
  const sub = effectiveSubscription(myTrader, rawState.settings);
  const days = graceDaysLeft(myTrader, rawState.settings);
  const out = [];
  if (sub === 'past_due') {
    out.push(
      <Banner
        key="pd"
        tone="warn"
        title={`Your £${rawState.settings.subscriptionPrice} renewal failed. ${days} day${days === 1 ? '' : 's'} left in your grace period.`}
        actions={showBillingLinks && <Link className="lw-btn lw-btn-outline lw-btn-sm" to="/trader/billing">{t('trader.updateCard')}</Link>}
      >
        You still appear in search until the grace period ends, then your profile is paused automatically.
      </Banner>
    );
  }
  if (sub === 'paused') {
    out.push(
      <Banner
        key="pa"
        tone="danger"
        title="Your profile is paused and hidden from search."
        actions={showBillingLinks && <Link className="lw-btn lw-btn-outline lw-btn-sm" to="/trader/billing">{t('trader.retryPayment')}</Link>}
      >
        The grace period ended without a successful payment. Pay the open invoice to go live again.
      </Banner>
    );
  }
  if (myTrader.subscription?.cancelAtPeriodEnd && sub === 'active') {
    out.push(
      <Banner key="ce" tone="info" title={`Your subscription ends on ${fmtDate(myTrader.subscription.renewsOn)}.`}>
        You keep leads and your storefront until then. Resume any time from Billing.
      </Banner>
    );
  }
  if (myTrader.kyc === 'pending') {
    out.push(
      <Banner
        key="kp"
        tone="info"
        title="Your credentials are being checked."
        actions={<Link className="lw-btn lw-btn-outline lw-btn-sm" to="/trader/storefront?tab=credentials">{t('trader.tab.credentials')}</Link>}
      >
        The Verified badge appears on your profile once our team approves your documents, usually within 2 working days.
      </Banner>
    );
  }
  if (myTrader.kyc === 'rejected') {
    out.push(
      <Banner
        key="kr"
        tone="danger"
        title="Verification was rejected."
        actions={<Link className="lw-btn lw-btn-outline lw-btn-sm" to="/trader/storefront?tab=credentials">{t('trader.upload')}</Link>}
      >
        Upload a valid trade certificate and insurance schedule to try again.
      </Banner>
    );
  }
  return out;
}

// ---------- account type, company details, verification documents ----------

export const emptyCompany = () => ({ legalName: '', companyNumber: '', vatNumber: '', registeredAddress: '' });

export function validateCompany(c) {
  const e = {};
  if (!c.legalName.trim()) e.legalName = 'Enter the name registered at Companies House, ending Ltd or Limited.';
  if (!COMPANY_NUMBER_RE.test(c.companyNumber.replace(/\s/g, ''))) e.companyNumber = 'Use 8 digits, or 2 letters and 6 digits, like 09876543 or SC123456.';
  if (c.vatNumber.trim() && !VAT_NUMBER_RE.test(c.vatNumber.replace(/\s/g, ''))) e.vatNumber = 'Use GB and 9 digits, like GB123456789, or leave blank if not VAT registered.';
  if (c.registeredAddress.trim().length < 8) e.registeredAddress = 'Enter the registered office address.';
  return e;
}

export const normaliseCompany = (c) => ({
  legalName: c.legalName.trim(),
  companyNumber: c.companyNumber.replace(/\s/g, '').toUpperCase(),
  vatNumber: c.vatNumber.replace(/\s/g, '').toUpperCase(),
  registeredAddress: c.registeredAddress.trim(),
});

/** Companies House fields; errors keyed by field, ids prefixed with `prefix-` */
export function CompanyFields({ value, onChange, errors = {}, prefix = 'co' }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <>
      <div className="pt-form-row">
        <Field label="Registered company name" error={errors.legalName} htmlFor={`${prefix}-legalName`}>
          {(a) => <input {...a} className="lw-input" autoComplete="organization" value={value.legalName} onChange={set('legalName')} aria-required="true" />}
        </Field>
        <Field label="Companies House number" error={errors.companyNumber} htmlFor={`${prefix}-companyNumber`}>
          {(a) => <input {...a} className="lw-input pt-num" placeholder="09876543" value={value.companyNumber} onChange={set('companyNumber')} aria-required="true" />}
        </Field>
      </div>
      <div className="pt-form-row">
        <Field label="VAT number" optional error={errors.vatNumber} help="Printed on the VAT invoices you issue." htmlFor={`${prefix}-vatNumber`}>
          {(a) => <input {...a} className="lw-input pt-num" placeholder="GB123456789" value={value.vatNumber} onChange={set('vatNumber')} />}
        </Field>
        <Field label="Registered office address" error={errors.registeredAddress} htmlFor={`${prefix}-registeredAddress`}>
          {(a) => <input {...a} className="lw-input" autoComplete="street-address" value={value.registeredAddress} onChange={set('registeredAddress')} aria-required="true" />}
        </Field>
      </div>
    </>
  );
}

/** Which verification documents this account type needs and which are on file */
export function useRequiredDocs(trader) {
  const required = REQUIRED_DOCS[trader?.accountType] || REQUIRED_DOCS.sole_trader;
  const rows = required.map((type) => {
    const docs = (trader?.documents || []).filter((d) => d.type === type);
    const best = docs.find((d) => d.status === 'approved') || docs.find((d) => d.status === 'pending') || docs[docs.length - 1] || null;
    return { type, doc: best };
  });
  const missing = rows.filter((r) => !r.doc || r.doc.status === 'rejected').map((r) => r.type);
  return { rows, missing, required };
}

export function RequiredDocsChecklist({ trader, onUpload }) {
  const { t } = useTranslation();
  const { rows } = useRequiredDocs(trader);
  return (
    <ul className="tr-doclist">
      {rows.map(({ type, doc }) => {
        const ok = doc && doc.status !== 'rejected';
        return (
          <li key={type}>
            {ok ? <CheckIcon size={16} /> : <FileIcon size={16} />}
            <span className="pt-cell-title">
              <strong>{type}</strong>
              <span>{doc ? doc.name : 'Not uploaded yet'}</span>
            </span>
            {doc ? <Badge tone={DOC_TONE[doc.status]}>{t(`trader.doc.${doc.status}`, doc.status)}</Badge> : <Badge tone="danger">Missing</Badge>}
            <label className="lw-btn lw-btn-outline lw-btn-sm tr-file">
              <UploadIcon size={14} /> {doc ? 'Replace' : t('trader.upload')}
              <span className="visually-hidden"> {type}</span>
              <input
                type="file"
                accept=".pdf,image/*"
                className="visually-hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) onUpload({ name: f.name, type });
                }}
              />
            </label>
          </li>
        );
      })}
    </ul>
  );
}
