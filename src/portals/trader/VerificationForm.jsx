// Spec 4.3: the two-stage verification packet form (Stage 1 identity, right to
// work, address and, for companies, the corporate entity; Stage 2 trade
// qualifications with grade levels). Reused by /trader/verification and the
// onboarding credentials step. Files are mocked: we keep the name and size.

import { useId, useState } from 'react';
import { AlertTriangle, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { COMPANY_NUMBER_RE, VAT_NUMBER_RE } from '../../services/marketplaceService';
import {
  ADDRESS_DOC_TYPES,
  ADDRESS_MAX_AGE_DAYS,
  GRADE_LEVELS,
  gradeLabel,
  ID_DOC_TYPES,
  NATIONALITY_OPTIONS,
  needsRightToWork,
} from '../../constants/qualifications';
import { fmtDate, timeAgo } from '../../utils/time';
import { Badge, Field, Spinner } from '../../portal/ui';
import '../../styles/v2-verification.css';

// ---------- shared labels (also used by the admin queue) ----------

export const STAGE_META = {
  not_started: { label: 'Not submitted', tone: 'off' },
  draft: { label: 'Draft', tone: 'off' },
  ai_flagged: { label: 'AI flagged', tone: 'warn' },
  queued: { label: 'In manual review', tone: 'info' },
  clarification: { label: 'Clarification needed', tone: 'warn' },
  verified: { label: 'Verified', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'danger' },
  withdrawn: { label: 'Withdrawn', tone: 'off' },
};

export function PacketStageBadge({ stage }) {
  const m = STAGE_META[stage] || STAGE_META.not_started;
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function AiResultBadge({ result }) {
  if (!result) return <Badge tone="off">Not screened</Badge>;
  const n = result.flags?.length || 0;
  return result.status === 'AI_PASSED' ? <Badge tone="ok">AI passed</Badge> : <Badge tone="warn">AI flagged{n ? `, ${n}` : ''}</Badge>;
}

export const WORK_RIGHTS = {
  'self-employed': 'Self-employed work permitted',
  employed: 'Employment only',
  none: 'No work rights',
};

export const EMPLOYMENT_PROOF_TYPES = ['Appointment letter', 'Companies House officer listing', 'Signed authorisation on letterhead'];

export const FIELD_LABELS = {
  idProof: 'Photo ID',
  ukVisaWorkPermit: 'Right to work',
  addressProof: 'Proof of address',
  companyDocs: 'Company documents',
  certifications: 'Qualifications',
};

export const EXTRACTED_LABELS = {
  fullName: 'Name read from ID',
  nationality: 'Nationality',
  idExpiry: 'ID expires',
  visaExpiry: 'Visa expires',
  workRights: 'Work rights',
  addressIssued: 'Address proof issued',
  companyName: 'Company name',
  companyNumber: 'Company number',
  directorListed: 'Officer listed',
  grades: 'Grades read',
};

/** "2 days ago" / "yesterday" / "on 3 Nov 2026", for use mid-sentence */
export const agoText = (iso) => {
  const s = timeAgo(iso);
  return /ago$|^Just now$|^Yesterday$/.test(s) ? s.toLowerCase() : `on ${s}`;
};

const isDateKey = (k) => /Expiry$|Issued$/.test(k);

/** extractedData as [label, value] rows, dates formatted, empties dropped */
export function extractedRows(data = {}) {
  return Object.entries(data || {})
    .map(([k, v]) => {
      const value = Array.isArray(v) ? v.join(', ') : isDateKey(k) && v ? fmtDate(v) : v;
      return [EXTRACTED_LABELS[k] || k, value];
    })
    .filter(([, v]) => v !== '' && v != null);
}

/** Every file in a packet as rows for a documents list */
export function packetDocuments(p) {
  if (!p) return [];
  const rows = [];
  const add = (field, label, fileName, detail) => fileName && rows.push({ key: `${field}-${label}-${fileName}`, field, label, fileName, detail });
  if (p.idProof) add('idProof', p.idProof.docType || 'Photo ID', p.idProof.fileName, [p.idProof.nameOnDoc && `Name: ${p.idProof.nameOnDoc}`, p.idProof.expiresOn && `Expires ${fmtDate(p.idProof.expiresOn)}`].filter(Boolean).join(', '));
  if (p.ukVisaWorkPermit) {
    const v = p.ukVisaWorkPermit;
    const detail = [v.shareCode && `Share code ${v.shareCode}`, v.expiresOn && `Expires ${fmtDate(v.expiresOn)}`, WORK_RIGHTS[v.workRights]].filter(Boolean).join(', ');
    if (v.fileName) add('ukVisaWorkPermit', 'UK visa / eVisa', v.fileName, detail);
    else if (v.shareCode) rows.push({ key: 'rtw-code', field: 'ukVisaWorkPermit', label: 'eVisa share code', fileName: '', detail });
  }
  if (p.addressProof) add('addressProof', p.addressProof.docType || 'Proof of address', p.addressProof.fileName, [p.addressProof.issuedOn && `Issued ${fmtDate(p.addressProof.issuedOn)}`, p.addressProof.address].filter(Boolean).join(', '));
  const d = p.companyDocs;
  if (d) {
    add('companyDocs', 'Certificate of Incorporation', d.incorporationCert, d.registrationNo ? `Company ${d.registrationNo}` : '');
    add('companyDocs', 'VAT certificate', d.vatCert, d.vatNumber || '');
    add('companyDocs', 'Public Liability Insurance', d.insurance, '');
    add('companyDocs', d.employmentProofType || 'Proof of employment or directorship', d.employmentProof, d.employmentProofType ? 'Representative authority' : '');
  }
  (p.certifications || []).forEach((c) => add('certifications', c.title || 'Qualification', c.fileName, [c.issuingCollege, gradeLabel(c.gradeLevel)].filter(Boolean).join(', ')));
  return rows;
}

const fmtSize = (n) => (!n ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const daysAgo = (d) => (d ? Math.floor((Date.now() - new Date(d)) / 86400000) : null);
const blankCert = () => ({ id: '', title: '', issuingCollege: '', gradeLevel: '', awardedOn: '', fileName: '' });

/** Packet (or nothing) to the editable draft shape */
function toDraft(initial, company) {
  const p = initial || {};
  const co = company || {};
  return {
    nationality: p.nationality || '',
    idProof: { docType: '', fileName: '', nameOnDoc: '', expiresOn: '', ...(p.idProof || {}) },
    ukVisaWorkPermit: { fileName: '', shareCode: '', expiresOn: '', workRights: '', ...(p.ukVisaWorkPermit || {}) },
    addressProof: { docType: '', fileName: '', issuedOn: '', address: '', ...(p.addressProof || {}) },
    certifications: (p.certifications || []).map((c) => ({ ...blankCert(), ...c })),
    companyDocs: {
      legalName: co.legalName || '',
      registrationNo: co.companyNumber || '',
      vatNumber: co.vatNumber || '',
      registeredAddress: co.registeredAddress || '',
      incorporationCert: '',
      vatCert: '',
      insurance: '',
      employmentProof: '',
      employmentProofType: '',
      ...Object.fromEntries(Object.entries(p.companyDocs || {}).filter(([, v]) => v)),
    },
  };
}

function validate(d, isCo) {
  const e = {};
  const req = (path, ok, msg) => !ok && (e[path] = msg);
  req('nationality', d.nationality, 'Choose your nationality.');
  if (needsRightToWork(d.nationality)) {
    const v = d.ukVisaWorkPermit;
    req('ukVisaWorkPermit.fileName', v.fileName || v.shareCode, 'Upload your visa or eVisa, or enter a share code below.');
    if (v.shareCode && !/^[A-Z0-9]{9}$/i.test(v.shareCode.replace(/\s/g, ''))) e['ukVisaWorkPermit.shareCode'] = 'Share codes are 9 letters and numbers, like W7KX2PQ4M.';
    req('ukVisaWorkPermit.expiresOn', v.expiresOn, 'Enter the date your permission ends.');
    req('ukVisaWorkPermit.workRights', v.workRights, 'Choose what your visa lets you do.');
  }
  req('idProof.docType', d.idProof.docType, 'Choose the type of ID.');
  req('idProof.fileName', d.idProof.fileName, 'Upload a clear photo or scan of your ID.');
  req('idProof.nameOnDoc', d.idProof.nameOnDoc.trim(), 'Enter your name exactly as printed on the ID.');
  req('idProof.expiresOn', d.idProof.expiresOn, 'Enter the expiry date printed on the ID.');
  req('addressProof.docType', d.addressProof.docType, 'Choose the type of document.');
  req('addressProof.fileName', d.addressProof.fileName, 'Upload the document.');
  req('addressProof.issuedOn', d.addressProof.issuedOn, 'Enter the date printed on the document.');
  req('addressProof.address', d.addressProof.address.trim().length >= 8, 'Enter the address shown on the document.');
  if (isCo) {
    const c = d.companyDocs;
    req('companyDocs.legalName', c.legalName.trim(), 'Enter the name registered at Companies House.');
    req('companyDocs.registrationNo', COMPANY_NUMBER_RE.test(c.registrationNo.replace(/\s/g, '')), 'Use 8 digits, or 2 letters and 6 digits, like 09876543 or SC123456.');
    if (c.vatNumber.trim() && !VAT_NUMBER_RE.test(c.vatNumber.replace(/\s/g, ''))) e['companyDocs.vatNumber'] = 'Use GB and 9 digits, like GB123456789, or leave blank.';
    req('companyDocs.registeredAddress', c.registeredAddress.trim().length >= 8, 'Enter the registered office address.');
    req('companyDocs.incorporationCert', c.incorporationCert, 'Upload the Certificate of Incorporation.');
    req('companyDocs.insurance', c.insurance, 'Upload your Public Liability Insurance schedule.');
    req('companyDocs.employmentProofType', c.employmentProofType, 'Choose how you prove your authority.');
    req('companyDocs.employmentProof', c.employmentProof, 'Upload the document.');
  }
  d.certifications.forEach((c, i) => {
    const touched = c.title || c.issuingCollege || c.gradeLevel || c.awardedOn || c.fileName;
    if (!touched) return;
    req(`certifications.${i}.title`, c.title.trim(), 'Enter the qualification title.');
    req(`certifications.${i}.gradeLevel`, c.gradeLevel, 'Choose the grade level.');
    req(`certifications.${i}.fileName`, c.fileName, 'Upload the certificate.');
  });
  return e;
}

// ---------- small pieces ----------

function FlagList({ flags }) {
  if (!flags?.length) return null;
  return (
    <ul className="vf-flags" aria-label="Flagged by AI screening">
      {flags.map((f) => (
        <li key={f.code}>
          <AlertTriangle size={14} aria-hidden="true" />
          <span>{f.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Mocked upload: keeps the chosen file's name and size */
export function FileInput({ id, value, size, onChange, readOnly, accept = '.pdf,image/*', describedBy, invalid }) {
  return (
    <div className={`vf-file${invalid ? ' is-invalid' : ''}`}>
      <FileText size={16} aria-hidden="true" />
      <span className={`vf-file-name${value ? '' : ' is-empty'}`}>
        {value || 'No file chosen'}
        {value && size ? <span className="vf-file-size"> {fmtSize(size)}</span> : null}
      </span>
      {!readOnly && (
        <label className="lw-btn lw-btn-outline lw-btn-sm vf-file-btn">
          <Upload size={14} aria-hidden="true" /> {value ? 'Replace' : 'Choose file'}
          <input
            id={id}
            type="file"
            accept={accept}
            className="visually-hidden"
            aria-describedby={describedBy}
            aria-invalid={invalid ? 'true' : undefined}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onChange(f.name, f.size);
            }}
          />
        </label>
      )}
    </div>
  );
}

function Section({ title, description, flags, children, step }) {
  const hid = useId();
  return (
    <section className={`vf-sec${flags?.length ? ' is-flagged' : ''}`} aria-labelledby={hid}>
      <div className="vf-sec-head">
        <h3 id={hid}>
          {step && <span className="vf-step">{step}</span>}
          {title}
        </h3>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Sub({ title, flags, children, hint }) {
  return (
    <fieldset className={`vf-sub${flags?.length ? ' is-flagged' : ''}`}>
      <legend>{title}</legend>
      {hint && <p className="vf-hint">{hint}</p>}
      <FlagList flags={flags} />
      {children}
    </fieldset>
  );
}

// ---------- the form ----------

/**
 * Props:
 *  accountType  'sole_trader' | 'company'
 *  initial      latest packet to prefill from (optional)
 *  company      trader.company, prefills the corporate section
 *  flags        AI flags [{ code, field, text }] shown next to their section
 *  readOnly     show the packet without inputs
 *  onSubmit     (fields) => void; fields match submitVerification
 *  submitting, error, submitLabel
 *  leading      node on the left of the action bar (e.g. Back)
 *  trailing     node before the submit button (e.g. Skip for now)
 */
export default function VerificationForm({ accountType, initial, company, flags = [], readOnly = false, onSubmit, submitting = false, error, submitLabel = 'Submit for verification', leading, trailing, idPrefix = 'vf' }) {
  const isCo = accountType === 'company';
  const [d, setD] = useState(() => toDraft(initial, company));
  const [sizes, setSizes] = useState({});
  const [errors, setErrors] = useState({});
  const rtw = needsRightToWork(d.nationality);
  const flagsFor = (field) => flags.filter((f) => f.field === field);
  const id = (path) => `${idPrefix}-${path.replace(/\./g, '-')}`;

  const setPath = (path, value) => {
    setD((prev) => {
      const next = structuredClone(prev);
      const keys = path.split('.');
      let o = next;
      keys.slice(0, -1).forEach((k) => {
        o = o[k];
      });
      o[keys[keys.length - 1]] = value;
      return next;
    });
    if (errors[path]) setErrors((e) => ({ ...e, [path]: '' }));
  };
  const setFile = (path) => (name, size) => {
    setPath(path, name);
    setSizes((s) => ({ ...s, [path]: size }));
  };

  if (readOnly) return <PacketSummary packet={initial} flags={flags} isCo={isCo} />;

  const submit = (e) => {
    e.preventDefault();
    const errs = validate(d, isCo);
    setErrors(errs);
    const first = Object.keys(errs).find((k) => errs[k]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    const strip = (s) => String(s || '').replace(/\s/g, '').toUpperCase();
    onSubmit?.({
      nationality: d.nationality,
      idProof: { ...d.idProof, nameOnDoc: d.idProof.nameOnDoc.trim(), fileSize: sizes['idProof.fileName'] || d.idProof.fileSize || 0 },
      ukVisaWorkPermit: rtw ? { ...d.ukVisaWorkPermit, shareCode: strip(d.ukVisaWorkPermit.shareCode), fileSize: sizes['ukVisaWorkPermit.fileName'] || d.ukVisaWorkPermit.fileSize || 0 } : null,
      addressProof: { ...d.addressProof, address: d.addressProof.address.trim(), fileSize: sizes['addressProof.fileName'] || d.addressProof.fileSize || 0 },
      certifications: d.certifications
        .filter((c) => c.title.trim())
        .map((c, i) => ({ ...(c.id ? { id: c.id } : {}), title: c.title.trim(), issuingCollege: c.issuingCollege.trim(), gradeLevel: c.gradeLevel, awardedOn: c.awardedOn, fileName: c.fileName, fileSize: sizes[`certifications.${i}.fileName`] || c.fileSize || 0 })),
      ...(isCo
        ? {
            companyDocs: {
              ...d.companyDocs,
              legalName: d.companyDocs.legalName.trim(),
              registrationNo: strip(d.companyDocs.registrationNo),
              vatNumber: strip(d.companyDocs.vatNumber),
              registeredAddress: d.companyDocs.registeredAddress.trim(),
            },
          }
        : {}),
    });
  };

  // Field helpers: Field gives id + aria wiring; we pin the id so errors can focus it
  const text = (path, label, { help, optional, placeholder, type = 'text', autoComplete, inputMode, maxLength } = {}) => (
    <Field label={label} optional={optional} help={help} error={errors[path]} htmlFor={id(path)}>
      {(a) => (
        <input
          {...a}
          className="lw-input"
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          value={path.split('.').reduce((o, k) => o?.[k], d) || ''}
          onChange={(e) => setPath(path, e.target.value)}
          aria-required={optional ? undefined : 'true'}
        />
      )}
    </Field>
  );
  const select = (path, label, options, { help, placeholder = 'Choose…' } = {}) => (
    <Field label={label} help={help} error={errors[path]} htmlFor={id(path)}>
      {(a) => (
        <select {...a} className="lw-select" value={path.split('.').reduce((o, k) => o?.[k], d) || ''} onChange={(e) => setPath(path, e.target.value)} aria-required="true">
          <option value="">{placeholder}</option>
          {options.map((o) => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
      )}
    </Field>
  );
  const file = (path, label, { help, optional } = {}) => (
    <Field label={label} optional={optional} help={help} error={errors[path]} htmlFor={id(path)}>
      {(a) => (
        <FileInput
          id={a.id}
          describedBy={a['aria-describedby']}
          invalid={!!errors[path]}
          value={path.split('.').reduce((o, k) => o?.[k], d) || ''}
          size={sizes[path] || 0}
          onChange={setFile(path)}
        />
      )}
    </Field>
  );

  const addrAge = daysAgo(d.addressProof.issuedOn);
  const stage1Flags = [...flagsFor('idProof'), ...flagsFor('ukVisaWorkPermit'), ...flagsFor('addressProof')];

  return (
    <form className="vf-form" onSubmit={submit} noValidate>
      <Section step="1" title="Identity, right to work and address" description="Read by AI screening first, then checked by a verification officer." flags={stage1Flags}>
        <div className="tu-form-2 vf-grid">{select('nationality', 'Nationality', NATIONALITY_OPTIONS, { help: rtw ? 'Non-UK/Irish nationals also show right to work.' : 'British and Irish nationals need no visa.' })}</div>

        {rtw && (
          <Sub title="UK visa or eVisa" flags={flagsFor('ukVisaWorkPermit')} hint="Upload your visa, BRP or eVisa status, or give a share code from GOV.UK so we can check it online.">
            <div className="tu-form-2 vf-grid">
              {file('ukVisaWorkPermit.fileName', 'Visa or eVisa document', { optional: !!d.ukVisaWorkPermit.shareCode })}
              {text('ukVisaWorkPermit.shareCode', 'Share code', { optional: !!d.ukVisaWorkPermit.fileName, placeholder: 'W7KX2PQ4M', maxLength: 11, help: '9 letters and numbers from “Prove your right to work”.' })}
              {text('ukVisaWorkPermit.expiresOn', 'Permission ends', { type: 'date' })}
              {select('ukVisaWorkPermit.workRights', 'Work rights', Object.entries(WORK_RIGHTS).map(([value, label]) => ({ value, label })))}
            </div>
          </Sub>
        )}

        <Sub title="Photo ID" flags={flagsFor('idProof')}>
          <div className="tu-form-2 vf-grid">
            {select('idProof.docType', 'Document type', ID_DOC_TYPES)}
            {file('idProof.fileName', 'Photo or scan', { help: 'All four corners visible, no glare.' })}
            {text('idProof.nameOnDoc', 'Name exactly as on the document', { autoComplete: 'name', help: 'Include middle names. It must match your account name.' })}
            {text('idProof.expiresOn', 'Expiry date', { type: 'date' })}
          </div>
        </Sub>

        <Sub title="Proof of address" flags={flagsFor('addressProof')}>
          <div className="tu-form-2 vf-grid">
            {select('addressProof.docType', 'Document type', ADDRESS_DOC_TYPES)}
            {file('addressProof.fileName', 'Document')}
            <Field
              label="Issue date"
              error={errors['addressProof.issuedOn']}
              help={addrAge != null && addrAge > ADDRESS_MAX_AGE_DAYS ? `This is ${addrAge} days old. Use one issued within ${ADDRESS_MAX_AGE_DAYS} days.` : `Must be issued within the last ${ADDRESS_MAX_AGE_DAYS} days.`}
              htmlFor={id('addressProof.issuedOn')}
            >
              {(a) => <input {...a} className={`lw-input${addrAge > ADDRESS_MAX_AGE_DAYS ? ' vf-warn-input' : ''}`} type="date" value={d.addressProof.issuedOn} onChange={(e) => setPath('addressProof.issuedOn', e.target.value)} aria-required="true" />}
            </Field>
            {text('addressProof.address', 'Address on the document', { autoComplete: 'street-address' })}
          </div>
        </Sub>
      </Section>

      {isCo && (
        <Section title="Corporate entity and representative authority" description="Know Your Business: the company and your right to act for it." flags={flagsFor('companyDocs')}>
          <FlagList flags={flagsFor('companyDocs')} />
          <div className="tu-form-2 vf-grid">
            {text('companyDocs.legalName', 'Registered company name', { autoComplete: 'organization' })}
            {text('companyDocs.registrationNo', 'Companies House number', { placeholder: '09876543' })}
            {text('companyDocs.vatNumber', 'VAT number', { optional: true, placeholder: 'GB123456789' })}
            {text('companyDocs.registeredAddress', 'Registered office address', { autoComplete: 'street-address' })}
            {file('companyDocs.incorporationCert', 'Certificate of Incorporation')}
            {file('companyDocs.vatCert', 'VAT registration certificate', { optional: true })}
            {file('companyDocs.insurance', 'Public Liability Insurance', { help: 'Current schedule showing the cover amount.' })}
          </div>
          <Sub title="Proof of employment or directorship">
            <div className="tu-form-2 vf-grid">
              {select('companyDocs.employmentProofType', 'Evidence type', EMPLOYMENT_PROOF_TYPES)}
              {file('companyDocs.employmentProof', 'Document')}
            </div>
          </Sub>
        </Section>
      )}

      <Section step="2" title="Trade qualifications and grade levels" description="Approved grades show on your listing and let customers filter by level." flags={flagsFor('certifications')}>
        <FlagList flags={flagsFor('certifications')} />
        {d.certifications.length === 0 && <p className="vf-hint">No qualifications added. Add your NVQ, City &amp; Guilds or trade registration so customers can filter by level.</p>}
        <ol className="vf-certs">
          {d.certifications.map((c, i) => (
            <li key={c.id || `new-${i}`} className="vf-cert">
              <div className="vf-cert-head">
                <span className="vf-cert-num">Qualification {i + 1}</span>
                <button
                  type="button"
                  className="lw-btn pt-btn-ghost lw-btn-sm vf-danger"
                  onClick={() => {
                    setD((p) => ({ ...p, certifications: p.certifications.filter((_, j) => j !== i) }));
                    setSizes((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith('certifications.'))));
                    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith('certifications.'))));
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" /> Remove<span className="visually-hidden"> qualification {i + 1}</span>
                </button>
              </div>
              <div className="vf-cert-grid">
                {text(`certifications.${i}.title`, 'Title', { placeholder: 'NVQ Level 3 Plumbing' })}
                {text(`certifications.${i}.issuingCollege`, 'Issuing college or body', { optional: true, placeholder: 'City & Guilds' })}
                {select(`certifications.${i}.gradeLevel`, 'Grade level', GRADE_LEVELS.map((g) => ({ value: g.id, label: g.label })))}
                {text(`certifications.${i}.awardedOn`, 'Awarded', { type: 'date', optional: true })}
                {file(`certifications.${i}.fileName`, 'Certificate')}
              </div>
            </li>
          ))}
        </ol>
        <div>
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setD((p) => ({ ...p, certifications: [...p.certifications, blankCert()] }))}>
            <Plus size={14} aria-hidden="true" /> Add qualification
          </button>
        </div>
      </Section>

      {error && (
        <p className="pt-help is-error vf-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="vf-actions">
        {leading}
        <span className="pt-spacer" />
        {trailing}
        <button type="submit" className="lw-btn lw-btn-primary" disabled={submitting} aria-busy={submitting || undefined}>
          {submitting && <Spinner />} {submitLabel}
        </button>
      </div>
    </form>
  );
}

/** Read-only view of a submitted packet (queued or verified) */
export function PacketSummary({ packet, flags = [], isCo }) {
  if (!packet) return null;
  const v = packet.ukVisaWorkPermit;
  const c = packet.companyDocs || {};
  const row = (label, value) =>
    value ? (
      <>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </>
    ) : null;
  return (
    <div className="vf-form">
      <Section step="1" title="Identity, right to work and address">
        <dl className="tu-dl vf-dl">
          {row('Nationality', packet.nationality)}
          {row('Photo ID', packet.idProof && `${packet.idProof.docType}, ${packet.idProof.fileName}`)}
          {row('Name on ID', packet.idProof?.nameOnDoc)}
          {row('ID expires', packet.idProof?.expiresOn && fmtDate(packet.idProof.expiresOn))}
          {v && row('Right to work', [v.fileName, v.shareCode && `share code ${v.shareCode}`].filter(Boolean).join(', '))}
          {v && row('Permission ends', v.expiresOn && fmtDate(v.expiresOn))}
          {v && row('Work rights', WORK_RIGHTS[v.workRights])}
          {row('Proof of address', packet.addressProof && `${packet.addressProof.docType}, ${packet.addressProof.fileName}`)}
          {row('Address issued', packet.addressProof?.issuedOn && fmtDate(packet.addressProof.issuedOn))}
          {row('Address', packet.addressProof?.address)}
        </dl>
        <FlagList flags={flags.filter((f) => ['idProof', 'ukVisaWorkPermit', 'addressProof'].includes(f.field))} />
      </Section>
      {isCo && packet.companyDocs && (
        <Section title="Corporate entity and representative authority">
          <dl className="tu-dl vf-dl">
            {row('Company', c.legalName)}
            {row('Companies House', c.registrationNo)}
            {row('VAT number', c.vatNumber)}
            {row('Registered office', c.registeredAddress)}
            {row('Incorporation', c.incorporationCert)}
            {row('VAT certificate', c.vatCert)}
            {row('Insurance', c.insurance)}
            {row(c.employmentProofType || 'Authority', c.employmentProof)}
          </dl>
        </Section>
      )}
      <Section step="2" title="Trade qualifications and grade levels">
        {(packet.certifications || []).length === 0 ? (
          <p className="vf-hint">No qualifications submitted.</p>
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack vf-table">
              <thead>
                <tr>
                  <th scope="col">Qualification</th>
                  <th scope="col">Grade</th>
                  <th scope="col">Awarded</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {packet.certifications.map((q) => (
                  <tr key={q.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <strong>{q.title}</strong>
                        <span>{[q.issuingCollege, q.fileName].filter(Boolean).join(', ')}</span>
                      </div>
                    </td>
                    <td data-label="Grade">{gradeLabel(q.gradeLevel) || 'Not read'}</td>
                    <td data-label="Awarded">{q.awardedOn ? fmtDate(q.awardedOn) : 'Not given'}</td>
                    <td data-label="Status">
                      <CertStatusBadge status={q.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}

export function CertStatusBadge({ status }) {
  if (status === 'approved') return <Badge tone="ok">Approved</Badge>;
  if (status === 'rejected') return <Badge tone="danger">Rejected</Badge>;
  return <Badge tone="warn">Pending</Badge>;
}
