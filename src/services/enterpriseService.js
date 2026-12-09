// v2.0 enterprise layer of the mock backend (Kyptronix spec v2, modules 4.2–4.8).
// Same contract as marketplaceService: pure (state, actor, ...args) => { ok, state, error?, result? }.

import { ADMIN_MODULES, SUPER_ADMIN_ROLE_ID } from '../constants/rbac';
import { defaultNotificationPrefs } from '../constants/notificationChannels';
import {
  ADDRESS_MAX_AGE_DAYS,
  gradeById,
  GRADE_LEVELS,
  needsRightToWork,
  VISA_WARN_DAYS,
} from '../constants/qualifications';
import { formatGBP } from '../utils/formatters';
import { nowIso } from '../utils/time';
import { DEFAULT_WEIGHTS } from './aiMatchService';
import {
  activeTeamMembers,
  addFlag,
  adminIds,
  audit,
  bump,
  COMPANY_NUMBER_RE,
  fail,
  findJob,
  findTrader,
  findUser,
  hasTraderPermission,
  isCompany,
  notify,
  ok,
  patchJob,
  planPrice,
  publishReview,
  rand,
  teamMembers,
  teamRoleOf,
  traderRecipients,
  VAT_NUMBER_RE,
  withEvent,
} from './marketplaceService';
import { guidelinePhrases, moderateText } from './moderationService';
import { adminDenied, isSuperAdmin, staffRolesOf } from './rbacService';

const DAY = 86400000;
const CLOSED_JOB = ['PAID & CLOSED', 'CANCELLED', 'DECLINED'];
const daysFromNow = (iso) => (iso ? Math.round((new Date(iso) - Date.now()) / DAY) : null);
const daysAgo = (iso) => (iso ? Math.round((Date.now() - new Date(iso)) / DAY) : null);
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
const managersOf = (state, companyId) => traderRecipients(state, { traderId: companyId });

// =====================================================================
// 4.3 Two-stage verification: AI Level 1 screening + manual Level 2 review
// =====================================================================

export const VERIFICATION_SUBJECTS = {
  provider: 'Individual provider',
  company: 'Company (KYB)',
  external_worker: 'External worker',
  company_upgrade: 'Upgrade to company',
  qualification: 'Added qualification',
};

/** Overall state of a packet for badges and queue filters */
export const packetStage = (p) => {
  if (!p) return 'not_started';
  const m = p.manualReview?.status;
  if (m === 'VERIFIED') return 'verified';
  if (m === 'REJECTED') return 'rejected';
  if (m === 'CLARIFICATION') return 'clarification';
  if (m === 'WITHDRAWN') return 'withdrawn';
  if (p.aiScreeningResult?.status === 'AI_FLAGGED') return 'ai_flagged';
  if (p.aiScreeningResult?.status === 'AI_PASSED') return 'queued';
  return 'draft';
};

const needsCompanyDocs = (subject) => subject === 'company' || subject === 'company_upgrade';
const needsPersonalDocs = (subject) => !['company_upgrade', 'qualification'].includes(subject);

/**
 * Level 1: simulated OpenAI GPT-4o Vision + OCR pass. Deterministic so demos
 * repeat: checks legibility, name consistency, expiry dates, visa work rights,
 * address-proof age, company number format and extracts grade levels.
 */
export const screenPacket = (p, accountName = '') => {
  const flags = [];
  const add = (code, field, text) => flags.push({ code, field, text });
  const illegible = (f) => /blur|dark|low[-_]?res|unreadable/i.test(f || '');

  if (needsPersonalDocs(p.subject)) {
    if (!p.idProof?.fileName) add('id_missing', 'idProof', 'Photo ID is missing');
    else if (illegible(p.idProof.fileName)) add('id_illegible', 'idProof', 'Photo ID is not legible. Upload a sharper image.');
    if (p.idProof?.expiresOn && daysFromNow(p.idProof.expiresOn) < 0) add('id_expired', 'idProof', 'Photo ID has expired');
    const idName = norm(p.idProof?.nameOnDoc);
    const acct = norm(p.person?.name || accountName);
    // Surname must match, and the first name must match or be a short form of it (Dan / Daniel)
    const firstOk = idName.length && acct.length && (idName[0].startsWith(acct[0]) || acct[0].startsWith(idName[0]));
    if (idName.length && acct.length && (idName[idName.length - 1] !== acct[acct.length - 1] || !firstOk)) {
      add('name_mismatch', 'idProof', `Name on ID (“${p.idProof.nameOnDoc}”) does not match the account name (“${p.person?.name || accountName}”)`);
    }
    if (needsRightToWork(p.nationality)) {
      const v = p.ukVisaWorkPermit || {};
      if (!v.fileName && !v.shareCode) add('rtw_missing', 'ukVisaWorkPermit', 'Right-to-work evidence is required for non-UK/Irish nationals');
      if (v.shareCode && !/^[A-Z0-9]{9}$/i.test(String(v.shareCode).replace(/\s/g, ''))) add('share_code', 'ukVisaWorkPermit', 'eVisa share code must be 9 letters and numbers');
      const left = daysFromNow(v.expiresOn);
      if (left != null && left < 0) add('visa_expired', 'ukVisaWorkPermit', 'Visa or permit has expired');
      else if (left != null && left <= VISA_WARN_DAYS) add('visa_expiring', 'ukVisaWorkPermit', `Visa expiry within ${VISA_WARN_DAYS} days`);
      if (v.workRights === 'none') add('visa_conditions', 'ukVisaWorkPermit', 'Visa conditions do not permit self-employed or trade work');
    }
    if (!p.addressProof?.fileName) add('address_missing', 'addressProof', 'Proof of address is missing');
    else if (illegible(p.addressProof.fileName)) add('address_illegible', 'addressProof', 'Proof of address is not legible');
    const age = daysAgo(p.addressProof?.issuedOn);
    if (age != null && age > ADDRESS_MAX_AGE_DAYS) add('address_stale', 'addressProof', `Address proof older than ${ADDRESS_MAX_AGE_DAYS} days`);
  }

  (p.certifications || []).forEach((c, i) => {
    if (!c.fileName) add(`cert_file_${i}`, 'certifications', `“${c.title || 'Certification'}” has no file attached`);
    if (!c.gradeLevel) add(`cert_grade_${i}`, 'certifications', `Grade level could not be read from “${c.title || 'Certification'}”`);
  });

  if (needsCompanyDocs(p.subject)) {
    const d = p.companyDocs || {};
    if (!COMPANY_NUMBER_RE.test(String(d.registrationNo || '').replace(/\s/g, ''))) add('company_number', 'companyDocs', 'Companies House number is not in a valid format');
    if (!d.incorporationCert) add('incorporation_missing', 'companyDocs', 'Certificate of Incorporation is missing');
    if (!d.insurance) add('insurance_missing', 'companyDocs', 'Public Liability Insurance is missing');
    if (!d.employmentProof) add('authority_missing', 'companyDocs', 'Proof of employment or directorship is missing');
    if (d.vatNumber && !VAT_NUMBER_RE.test(String(d.vatNumber).replace(/\s/g, ''))) add('vat_format', 'companyDocs', 'VAT number is not in a valid format');
  }

  const extractedData = {
    fullName: p.idProof?.nameOnDoc || p.person?.name || '',
    nationality: p.nationality || '',
    idExpiry: p.idProof?.expiresOn || '',
    visaExpiry: p.ukVisaWorkPermit?.expiresOn || '',
    workRights: p.ukVisaWorkPermit?.workRights ? { 'self-employed': 'Self-employed permitted', employed: 'Employment permitted', none: 'No work rights' }[p.ukVisaWorkPermit.workRights] : needsRightToWork(p.nationality) ? '' : 'Not required (UK/Irish)',
    addressIssued: p.addressProof?.issuedOn || '',
    grades: (p.certifications || []).map((c) => gradeById(c.gradeLevel)?.label || c.title).filter(Boolean),
    ...(needsCompanyDocs(p.subject) ? { companyName: String(p.companyDocs?.legalName || '').toUpperCase(), companyNumber: p.companyDocs?.registrationNo || '' } : {}),
  };

  return { status: flags.length ? 'AI_FLAGGED' : 'AI_PASSED', model: 'GPT-4o Vision (simulated)', screenedAt: nowIso(), flags, extractedData };
};

export const findPacket = (state, id) => (state.verifications || []).find((v) => v.id === id);

/** Latest packet for a provider account (own KYC/KYB or a company upgrade) */
export const latestPacketFor = (state, traderId, subjects = ['provider', 'company']) =>
  (state.verifications || []).filter((v) => v.traderId === traderId && subjects.includes(v.subject)).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0] || null;

const cleanCerts = (certs = []) =>
  certs
    .filter((c) => String(c.title || '').trim())
    .map((c) => ({
      id: c.id || `c-${rand()}`,
      title: c.title.trim(),
      issuingCollege: String(c.issuingCollege || '').trim(),
      gradeLevel: GRADE_LEVELS.some((g) => g.id === c.gradeLevel) ? c.gradeLevel : '',
      awardedOn: c.awardedOn || '',
      fileName: c.fileName || '',
      status: 'pending',
    }));

const buildPacket = (fields, base) => ({
  ...base,
  person: { ...(base.person || {}), ...(fields.person || {}) },
  nationality: fields.nationality ?? base.nationality ?? '',
  idProof: fields.idProof ?? base.idProof ?? null,
  ukVisaWorkPermit: needsRightToWork(fields.nationality ?? base.nationality) ? fields.ukVisaWorkPermit ?? base.ukVisaWorkPermit ?? null : null,
  addressProof: fields.addressProof ?? base.addressProof ?? null,
  certifications: cleanCerts(fields.certifications ?? base.certifications),
  companyDocs: needsCompanyDocs(base.subject) ? { ...(base.companyDocs || {}), ...(fields.companyDocs || {}) } : null,
});

/** Run Level 1 and route: AI_PASSED → manual queue, AI_FLAGGED → back to the uploader */
const screenAndRoute = (state, packetObj, actor) => {
  const ai = screenPacket(packetObj, actor?.name);
  const passed = ai.status === 'AI_PASSED';
  const prevHistory = packetObj.manualReview?.history || [];
  const p = {
    ...packetObj,
    aiScreeningResult: ai,
    manualReview: { status: passed ? 'queued' : 'awaiting_reupload', reviewedBy: null, notes: '', at: null, history: prevHistory },
    updatedAt: nowIso(),
  };
  return { p, passed, ai };
};

const upsertPacket = (state, p) => {
  const exists = (state.verifications || []).some((v) => v.id === p.id);
  return { ...state, verifications: exists ? state.verifications.map((v) => (v.id === p.id ? p : v)) : [p, ...(state.verifications || [])] };
};

/**
 * Provider submits (or resubmits) their own KYC (sole trader) or KYB (company) packet.
 * fields: { nationality, idProof, ukVisaWorkPermit, addressProof, certifications, companyDocs }
 */
export const submitVerification = (state, actor, fields) => {
  if (!hasTraderPermission(actor, 'storefront')) return fail(state, 'You do not have permission to submit verification documents.');
  const trader = findTrader(state, actor.traderId);
  if (!trader) return fail(state, 'Provider account not found.');
  if (!fields?.nationality) return fail(state, 'Choose your nationality so we know which right-to-work evidence applies.');
  const subject = isCompany(trader) ? 'company' : 'provider';
  const prev = latestPacketFor(state, trader.id);
  if (prev && ['queued'].includes(packetStage(prev))) return fail(state, 'Your documents are already with our verification team.');
  if (prev && packetStage(prev) === 'verified') return fail(state, 'Your account is already verified. Add new qualifications with “Add a qualification”.');
  let s = state;
  let id = prev?.id;
  if (!id) {
    const [n, s2] = bump(s, 'ver');
    s = s2;
    id = `VER-${n}`;
  }
  const owner = findUser(s, trader.ownerId);
  const base = prev || {
    id,
    subject,
    traderId: trader.id,
    userId: trader.ownerId,
    companyId: null,
    accountType: trader.accountType,
    person: { name: owner?.name || actor.name, email: owner?.email || '', phone: owner?.phone || '', trade: trader.category },
    attempts: 0,
    submittedAt: nowIso(),
  };
  const draft = { ...buildPacket(fields, base), attempts: (base.attempts || 0) + 1 };
  const { p, passed, ai } = screenAndRoute(s, draft, owner || actor);
  s = upsertPacket(s, p);
  s = {
    ...s,
    traders: s.traders.map((t) =>
      t.id === trader.id ? { ...t, kyc: t.kyc === 'verified' ? 'verified' : 'pending', certifications: p.certifications.map((c) => ({ ...c, status: 'pending' })) } : t
    ),
  };
  s = notify(s, traderRecipients(s, { traderId: trader.id }), passed ? `AI screening passed (${p.id}). A verification officer will review your documents within 2 working days.` : `AI screening found ${ai.flags.length} issue${ai.flags.length === 1 ? '' : 's'} with ${p.id}. Please re-upload: ${ai.flags.map((f) => f.text).join('; ')}`, '/trader/verification', 'verification');
  if (passed) s = notify(s, adminIds(s), `${p.id} passed AI screening: ${trader.name} is ready for manual review`, `/admin/verification/${p.id}`, 'verification');
  return ok(s, { id: p.id, status: ai.status, flags: ai.flags });
};

/** Admin Level 2 decision: approve (VERIFIED), clarify (request more info) or reject, with audit notes */
export const adminReviewVerification = (state, admin, id, decision, notes = '') => {
  const denied = adminDenied(state, admin, 'verification', 'approve');
  if (denied) return fail(state, denied);
  const p = findPacket(state, id);
  if (!p) return fail(state, 'Verification packet not found.');
  if (packetStage(p) === 'verified') return fail(state, 'This packet is already verified.');
  if (packetStage(p) === 'withdrawn') return fail(state, 'The company withdrew this application.');
  if (!['queued', 'ai_flagged', 'clarification'].includes(packetStage(p))) return fail(state, 'This packet is not waiting for a decision.');
  // Overriding the AI screen needs a written reason for the audit trail
  if (decision === 'approve' && packetStage(p) === 'ai_flagged' && String(notes).trim().length < 5) return fail(state, 'Explain why you are approving despite the AI flags.');
  if (decision !== 'approve' && String(notes).trim().length < 5) return fail(state, 'Write a note the applicant will see (at least 5 characters).');
  const status = { approve: 'VERIFIED', clarify: 'CLARIFICATION', reject: 'REJECTED' }[decision];
  if (!status) return fail(state, 'Choose approve, clarify or reject.');
  const entry = { status, by: admin.name, notes: String(notes).trim(), at: nowIso() };
  const reviewed = { ...p, manualReview: { status, reviewedBy: admin.name, notes: entry.notes, at: entry.at, history: [...(p.manualReview?.history || []), entry] }, updatedAt: nowIso() };
  let s = upsertPacket(state, reviewed);
  const approvedCerts = reviewed.certifications.map((c) => ({ ...c, status: decision === 'approve' ? 'approved' : c.status }));
  const linkFor = p.subject === 'external_worker' ? '/trader/workforce' : p.subject === 'company_upgrade' ? '/trader/billing' : '/trader/verification';

  if (p.subject === 'provider' || p.subject === 'company') {
    s = {
      ...s,
      traders: s.traders.map((t) => {
        if (t.id !== p.traderId) return t;
        if (decision === 'approve') return { ...t, kyc: 'verified', verified: true, certifications: approvedCerts, documents: t.documents.map((d) => (d.status === 'pending' ? { ...d, status: 'approved' } : d)) };
        if (decision === 'reject') return { ...t, kyc: 'rejected', verified: false };
        return t;
      }),
    };
    const msgText =
      decision === 'approve'
        ? 'Verification complete — your Verified badge is live and your listing can appear in search.'
        : decision === 'clarify'
          ? `Verification team needs more information on ${p.id}: ${entry.notes}`
          : `Verification ${p.id} was rejected: ${entry.notes}`;
    s = notify(s, traderRecipients(s, { traderId: p.traderId }), msgText, linkFor, 'verification');
  }

  if (p.subject === 'qualification') {
    const ids = new Set(p.certifications.map((c) => c.id));
    s = {
      ...s,
      traders: s.traders.map((t) =>
        t.id === p.traderId
          ? { ...t, certifications: (t.certifications || []).map((c) => (ids.has(c.id) ? { ...c, status: decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'pending' } : c)) }
          : t
      ),
    };
    const title = p.certifications[0]?.title || 'qualification';
    const msgText = decision === 'approve' ? `“${title}” is verified and now shows on your profile and in search filters.` : decision === 'clarify' ? `More information needed on “${title}”: ${entry.notes}` : `“${title}” was not approved: ${entry.notes}`;
    s = notify(s, traderRecipients(s, { traderId: p.traderId }), msgText, '/trader/verification', 'verification');
  }

  if (p.subject === 'external_worker') {
    const managers = managersOf(s, p.companyId);
    if (decision === 'approve') {
      const prov = provisionExternalWorker(s, reviewed, approvedCerts);
      s = prov.state;
      s = notify(s, managers, `${p.person.name} passed verification. Their individual account is live and they are on your roster.`, '/trader/workforce', 'assignments');
    } else {
      s = {
        ...s,
        rosterLinks: (s.rosterLinks || []).map((r) => (r.verificationId === p.id ? { ...r, status: decision === 'reject' ? 'rejected' : 'pending_verification' } : r)),
      };
      s = notify(s, managers, decision === 'reject' ? `${p.person.name}'s verification was rejected: ${entry.notes}` : `Verification team needs more information for ${p.person.name}: ${entry.notes}`, '/trader/workforce', 'verification');
    }
  }

  if (p.subject === 'company_upgrade') {
    const t = findTrader(s, p.traderId);
    if (decision === 'approve') {
      const d = reviewed.companyDocs || {};
      // Ratings, reviews, jobs and credentials stay on the same record: nothing is lost in the move
      s = {
        ...s,
        traders: s.traders.map((x) =>
          x.id === p.traderId
            ? {
                ...x,
                accountType: 'company',
                company: { legalName: d.legalName, companyNumber: String(d.registrationNo || '').toUpperCase(), vatNumber: String(d.vatNumber || '').toUpperCase(), registeredAddress: d.registeredAddress || '' },
                invites: x.invites || [],
                upgrade: { ...(x.upgrade || {}), status: 'completed', completedAt: nowIso() },
              }
            : x
        ),
      };
      s = notify(s, traderRecipients(s, { traderId: p.traderId }), `Welcome to the Company plan — ${t?.name} is now a registered company. Your ratings, reviews and job history moved across.`, '/trader/billing', 'account');
    } else {
      s = {
        ...s,
        traders: s.traders.map((x) => {
          if (x.id !== p.traderId) return x;
          const upgrade = { ...(x.upgrade || {}), status: decision === 'reject' ? 'rejected' : 'clarification', note: entry.notes };
          if (decision !== 'reject' || !(x.upgrade?.proratedCharge > 0) || x.upgrade?.refunded) return { ...x, upgrade };
          // Rejected: refund the prorated Stripe charge as a credit line on the invoice history
          const amt = x.upgrade.proratedCharge;
          const credit = { id: `cn_${Date.now().toString(36)}`, date: nowIso(), amount: -amt, vat: -Math.round((amt / 6) * 100) / 100, status: 'refunded', description: 'Refund: company upgrade not approved' };
          return { ...x, upgrade: { ...upgrade, refunded: true }, subscription: { ...x.subscription, invoices: [credit, ...(x.subscription?.invoices || [])] } };
        }),
      };
      s = notify(s, traderRecipients(s, { traderId: p.traderId }), decision === 'reject' ? `Company upgrade rejected: ${entry.notes}. The prorated charge will be refunded.` : `Company upgrade needs more information: ${entry.notes}`, '/trader/billing', 'verification');
    }
  }

  const label = { approve: 'Verification approved', clarify: 'Verification clarification requested', reject: 'Verification rejected' }[decision];
  return ok(audit(s, admin, label, `${p.id} — ${p.person?.name || ''}${entry.notes ? ` — ${entry.notes}` : ''}`));
};

/** On approval of an external worker: create their linked Individual Account and roster link */
const provisionExternalWorker = (state, p, certs) => {
  const userId = `u-${rand()}`;
  const traderId = `t-${rand()}`;
  const company = findTrader(state, p.companyId);
  const user = {
    id: userId,
    role: 'trader',
    traderId,
    teamRole: 'owner',
    name: p.person.name,
    email: String(p.person.email || '').toLowerCase(),
    password: 'welcome1234',
    phone: p.person.phone || '',
    status: 'active',
    joined: nowIso(),
    warnings: 0,
    mustChangePassword: true,
    notifyPrefs: { email: true, sms: true, push: true },
    notificationPrefs: defaultNotificationPrefs(),
  };
  const trader = {
    id: traderId,
    ownerId: userId,
    accountType: 'sole_trader',
    company: null,
    invites: [],
    provisionedBy: p.companyId,
    name: p.person.name,
    category: p.person.trade || company?.category || 'General Maintenance',
    categoryIds: company?.categoryIds?.slice(0, 1) || [],
    area: company?.area || '',
    postcodes: company?.postcodes?.slice(0, 2) || [],
    cert: certs.find((c) => c.gradeLevel === 'registration')?.title || '',
    insurance: '',
    rating: 0,
    reviews: 0,
    nlp: 75,
    avgReplyMins: 30,
    reliability: 85,
    distance: company?.distance || 2,
    callout: '',
    phone: user.phone,
    verified: true,
    kyc: 'verified',
    suspended: false,
    radius: 10,
    x: 50,
    y: 50,
    bio: '',
    services: [],
    documents: [],
    certifications: certs,
    boost: false,
    // Sponsored by the company: no own subscription until they choose to list publicly
    subscription: { status: 'sponsored', startedOn: nowIso(), renewsOn: null, pastDueSince: null, cancelAtPeriodEnd: false, card: null, invoices: [] },
    reviewReplies: {},
  };
  let s = {
    ...state,
    users: [...state.users, user],
    traders: [...state.traders, trader],
    verifications: state.verifications.map((v) => (v.id === p.id ? { ...v, userId, traderId } : v)),
    rosterLinks: (state.rosterLinks || []).map((r) => (r.verificationId === p.id && r.status === 'pending_verification' ? { ...r, status: 'active', workerUserId: userId, workerTraderId: traderId, respondedAt: nowIso() } : r)),
  };
  s = markWorkspaceRead(s, p.companyId, userId);
  s = notify(s, userId, `Welcome to Local Workman. ${company?.name || 'Your company'} added you to their roster. Sign in with ${user.email} and the temporary password sent by SMS, then change it.`, '/trader/company-work', 'account');
  return { state: s, user };
};

/**
 * Add a qualification after the account is verified (spec 4.3 stage 2: credentials wallet).
 * It runs the same AI check and goes to the manual queue on its own; the rest of the
 * account stays verified meanwhile. cert: { title, issuingCollege, gradeLevel, awardedOn, fileName }
 */
export const addQualification = (state, actor, cert) => {
  if (!hasTraderPermission(actor, 'storefront')) return fail(state, 'You do not have permission to add credentials.');
  const trader = findTrader(state, actor.traderId);
  if (!trader) return fail(state, 'Provider account not found.');
  if (trader.kyc !== 'verified') return fail(state, 'Finish identity verification first. Add qualifications in the verification form.');
  const [c] = cleanCerts([cert]);
  if (!c) return fail(state, 'Enter the qualification title.');
  if (!c.issuingCollege) return fail(state, 'Enter the college or awarding body.');
  if (!c.fileName) return fail(state, 'Attach the certificate.');
  if ((trader.certifications || []).some((x) => x.title.toLowerCase() === c.title.toLowerCase() && x.status !== 'rejected')) return fail(state, 'This qualification is already on your account.');
  const [n, s0] = bump(state, 'ver');
  const owner = findUser(s0, trader.ownerId);
  const draft = { id: `VER-${n}`, subject: 'qualification', traderId: trader.id, userId: trader.ownerId, companyId: null, accountType: trader.accountType, person: { name: owner?.name || actor.name, email: owner?.email || '', phone: owner?.phone || '', trade: trader.category }, nationality: '', idProof: null, ukVisaWorkPermit: null, addressProof: null, certifications: [c], companyDocs: null, attempts: 1, submittedAt: nowIso() };
  const { p, passed, ai } = screenAndRoute(s0, draft, owner || actor);
  if (!passed) return fail(state, `AI screening could not accept this certificate: ${ai.flags.map((f) => f.text).join('; ')}`);
  let s = upsertPacket(s0, p);
  s = { ...s, traders: s.traders.map((t) => (t.id === trader.id ? { ...t, certifications: [...(t.certifications || []), { ...c, status: 'pending' }] } : t)) };
  s = notify(s, adminIds(s), `${p.id}: ${trader.name} added “${c.title}” for review`, `/admin/verification/${p.id}`, 'verification');
  return ok(s, { id: p.id, status: ai.status });
};

// =====================================================================
// 4.2 Individual → Company upgrade with Stripe proration
// =====================================================================

/** Prorated charge for the rest of the current billing period */
export const upgradeQuote = (state, trader) => {
  const plans = state.settings?.plans || { individual: 50, company: 120 };
  // Annual subscribers pay the discounted yearly difference for the rest of their paid year
  const yearly = trader?.subscription?.interval === 'year';
  const period = yearly ? 365 : 30;
  const factor = yearly ? 12 * (1 - Number(state.settings?.annualDiscountPct ?? 16) / 100) : 1;
  const diff = Math.max(0, Number(plans.company) - Number(plans.individual)) * factor;
  const renews = trader?.subscription?.renewsOn;
  const daysLeft = Math.min(period, Math.max(1, renews ? Math.ceil((new Date(renews) - Date.now()) / DAY) : period));
  const amount = Math.round(((diff * daysLeft) / period) * 100) / 100;
  return { diff: Math.round(diff * 100) / 100, daysLeft, period, interval: yearly ? 'year' : 'month', amount, vat: Math.round((amount / 6) * 100) / 100, individual: Number(plans.individual), company: Number(plans.company) };
};

/** fields: { companyDocs: { legalName, registrationNo, vatNumber, registeredAddress, incorporationCert, vatCert, insurance, employmentProof, employmentProofType } } */
export const startCompanyUpgrade = (state, actor, fields) => {
  if (!hasTraderPermission(actor, 'billing')) return fail(state, 'Only the account owner can upgrade the plan.');
  const trader = findTrader(state, actor.traderId);
  if (!trader || isCompany(trader)) return fail(state, 'This account is already on the Company plan.');
  if (trader.provisionedBy) return fail(state, 'Company-sponsored accounts cannot upgrade.');
  if (!['active', 'past_due'].includes(trader.subscription?.status)) return fail(state, 'Start your Individual subscription before upgrading.');
  if (['pending_verification', 'clarification'].includes(trader.upgrade?.status)) return fail(state, 'An upgrade is already waiting for verification.');
  const d = fields?.companyDocs || {};
  if (!String(d.legalName || '').trim()) return fail(state, 'Enter the registered company name.');
  if (!COMPANY_NUMBER_RE.test(String(d.registrationNo || '').replace(/\s/g, ''))) return fail(state, 'Enter the 8-character Companies House number, like 09481276 or SC123456.');
  if (!d.incorporationCert || !d.employmentProof || !d.insurance) return fail(state, 'Attach the Certificate of Incorporation, proof of directorship and Public Liability Insurance.');
  const q = upgradeQuote(state, trader);
  const [n, s0] = bump(state, 'ver');
  const id = `VER-${n}`;
  const owner = findUser(s0, trader.ownerId);
  const draft = {
    id,
    subject: 'company_upgrade',
    traderId: trader.id,
    userId: trader.ownerId,
    companyId: null,
    accountType: 'company',
    person: { name: owner?.name || actor.name, email: owner?.email || '', phone: owner?.phone || '', trade: trader.category },
    nationality: '',
    idProof: null,
    ukVisaWorkPermit: null,
    addressProof: null,
    certifications: [],
    companyDocs: { ...d, registrationNo: String(d.registrationNo).replace(/\s/g, '').toUpperCase() },
    attempts: 1,
    submittedAt: nowIso(),
  };
  const { p, passed, ai } = screenAndRoute(s0, draft, owner);
  let s = upsertPacket(s0, p);
  const inv = { id: `in_${rand()}`, date: nowIso(), amount: q.amount, vat: q.vat, status: 'paid', description: `Prorated upgrade to Company plan (${q.daysLeft} days)` };
  s = {
    ...s,
    traders: s.traders.map((t) =>
      t.id === trader.id
        ? {
            ...t,
            upgrade: { status: passed ? 'pending_verification' : 'ai_flagged', verificationId: id, requestedAt: nowIso(), proratedCharge: q.amount, legalName: d.legalName.trim() },
            subscription: { ...t.subscription, invoices: [inv, ...(t.subscription.invoices || [])] },
          }
        : t
    ),
  };
  s = notify(s, actor.id, `Charged ${formatGBP(q.amount)} (prorated). ${passed ? 'Your company documents passed AI screening and are with our verification team.' : `AI screening flagged: ${ai.flags.map((f) => f.text).join('; ')}`}`, '/trader/billing', 'payments');
  if (passed) s = notify(s, adminIds(s), `${id}: ${trader.name} requested an upgrade to Company (${d.legalName.trim()})`, `/admin/verification/${id}`, 'verification');
  return ok(s, { id, amount: q.amount, status: ai.status, flags: ai.flags });
};

/** Resubmit a flagged or clarification-requested upgrade packet with corrected company documents */
export const resubmitCompanyUpgrade = (state, actor, fields) => {
  const trader = findTrader(state, actor.traderId);
  const p = trader?.upgrade?.verificationId && findPacket(state, trader.upgrade.verificationId);
  if (!p) return fail(state, 'No upgrade request found.');
  if (!['ai_flagged', 'clarification'].includes(trader.upgrade.status)) return fail(state, 'This upgrade is not waiting for changes.');
  const draft = { ...buildPacket(fields, p), attempts: (p.attempts || 1) + 1 };
  const { p: next, passed, ai } = screenAndRoute(state, draft, actor);
  let s = upsertPacket(state, next);
  s = { ...s, traders: s.traders.map((t) => (t.id === trader.id ? { ...t, upgrade: { ...t.upgrade, status: passed ? 'pending_verification' : 'ai_flagged', legalName: next.companyDocs?.legalName || t.upgrade.legalName } } : t)) };
  if (passed) s = notify(s, adminIds(s), `${p.id}: upgrade resubmitted by ${trader.name}`, `/admin/verification/${p.id}`, 'verification');
  return ok(s, { status: ai.status, flags: ai.flags });
};

// =====================================================================
// 4.4 Workforce: roster hiring, external onboarding, dispatch with internal pricing
// =====================================================================

export const rosterFor = (state, companyId) => (state.rosterLinks || []).filter((r) => r.companyId === companyId && !['removed', 'declined'].includes(r.status));
export const rosterInvitesFor = (state, userId) => (state.rosterLinks || []).filter((r) => r.workerUserId === userId && r.status === 'invited');
export const companiesForWorker = (state, userId) => (state.rosterLinks || []).filter((r) => r.workerUserId === userId && r.status === 'active');
export const assignmentsForWorker = (state, userId) => (state.workAssignments || []).filter((a) => a.assignedWorkerId === userId);
export const assignmentsForCompany = (state, companyId) => (state.workAssignments || []).filter((a) => a.companyId === companyId);

/** Everyone a company can dispatch to: its own team plus active roster workers */
export const dispatchablePeople = (state, companyId) => {
  const team = activeTeamMembers(state, companyId).map((u) => ({ user: u, kind: 'team', rate: null }));
  const roster = rosterFor(state, companyId)
    .filter((r) => r.status === 'active' && r.workerUserId)
    .map((r) => ({ user: findUser(state, r.workerUserId), kind: r.kind === 'external' ? 'external' : 'platform', rate: r.defaultRate, link: r }))
    .filter((x) => x.user && x.user.status === 'active');
  return [...team, ...roster];
};

const companyOf = (state, actor, perm = 'assign') => {
  if (!hasTraderPermission(actor, perm)) return [null, 'You do not have permission to manage the workforce.'];
  const company = findTrader(state, actor.traderId);
  if (!isCompany(company)) return [null, 'Workforce dispatch is part of the Company plan.'];
  return [company, null];
};

/** Send a Roster Invitation to a verified Individual Provider on the platform */
export const inviteToRoster = (state, actor, { traderId, defaultRate, message: note }) => {
  const [company, err] = companyOf(state, actor, 'team');
  if (err) return fail(state, err);
  const target = findTrader(state, traderId);
  if (!target || isCompany(target)) return fail(state, 'Choose an individual provider.');
  if (target.kyc !== 'verified') return fail(state, 'Only verified providers can join a roster.');
  if (rosterFor(state, company.id).some((r) => r.workerTraderId === traderId && ['invited', 'active'].includes(r.status))) return fail(state, `${target.name} is already on your roster or invited.`);
  const rate = Number(defaultRate);
  if (!(rate > 0)) return fail(state, 'Enter an hourly rate above £0.');
  const [n, s0] = bump(state, 'rst');
  const link = { id: `rst-${n}`, companyId: company.id, workerUserId: target.ownerId, workerTraderId: target.id, kind: 'platform', status: 'invited', defaultRate: rate, message: String(note || '').trim(), invitedBy: actor.name, invitedAt: nowIso(), respondedAt: null };
  let s = { ...s0, rosterLinks: [link, ...(s0.rosterLinks || [])] };
  s = notify(s, target.ownerId, `${company.name} invited you to join their roster at ${formatGBP(rate)}/hr`, '/trader/company-work', 'assignments');
  return ok(audit(s, actor, 'Roster invitation sent', `${company.name} → ${target.name}`), link);
};

/** The invited individual accepts or declines */
export const respondRosterInvite = (state, actor, linkId, accept) => {
  const link = (state.rosterLinks || []).find((r) => r.id === linkId);
  if (!link || link.workerUserId !== actor.id) return fail(state, 'Invitation not found.');
  if (link.status !== 'invited') return fail(state, 'This invitation was already answered.');
  const company = findTrader(state, link.companyId);
  let s = { ...state, rosterLinks: state.rosterLinks.map((r) => (r.id === linkId ? { ...r, status: accept ? 'active' : 'declined', respondedAt: nowIso() } : r)) };
  if (accept) s = markWorkspaceRead(s, link.companyId, actor.id);
  s = notify(s, managersOf(s, link.companyId), `${actor.name} ${accept ? 'joined' : 'declined'} your roster`, '/trader/workforce', 'assignments');
  return ok(s, { company: company?.name });
};

/** Company removes a worker, or the worker leaves. Open assignments go back to unassigned. */
export const endRosterLink = (state, actor, linkId) => {
  const link = (state.rosterLinks || []).find((r) => r.id === linkId);
  if (!link) return fail(state, 'Roster entry not found.');
  const isWorker = link.workerUserId === actor.id;
  const isManager = actor.traderId === link.companyId && hasTraderPermission(actor, 'team');
  if (!isWorker && !isManager) return fail(state, 'You cannot change this roster entry.');
  const open = ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'];
  let s = {
    ...state,
    rosterLinks: state.rosterLinks.map((r) => (r.id === linkId ? { ...r, status: 'removed', endedAt: nowIso() } : r)),
    workAssignments: (state.workAssignments || []).map((a) => (a.companyId === link.companyId && a.assignedWorkerId === link.workerUserId && open.includes(a.status) ? { ...a, status: 'CANCELLED' } : a)),
    jobs: state.jobs.map((j) => (j.traderId === link.companyId && link.workerUserId && j.assignedTo === link.workerUserId && !CLOSED_JOB.includes(j.stage) ? { ...j, assignedTo: null } : j)),
    // A worker still in verification: withdraw the application so a later approval cannot recreate the link
    verifications: (state.verifications || []).map((v) =>
      v.id === link.verificationId && link.status === 'pending_verification' && packetStage(v) !== 'verified'
        ? { ...v, manualReview: { ...(v.manualReview || {}), status: 'WITHDRAWN', notes: `Withdrawn by ${actor.name}`, at: nowIso(), history: [...(v.manualReview?.history || []), { status: 'WITHDRAWN', by: actor.name, notes: 'Removed from the roster before review', at: nowIso() }] }, updatedAt: nowIso() }
        : v
    ),
  };
  if (isWorker) s = notify(s, managersOf(s, link.companyId), `${actor.name} left your roster`, '/trader/workforce', 'assignments');
  else if (link.workerUserId) s = notify(s, link.workerUserId, `${findTrader(s, link.companyId)?.name} removed you from their roster`, '/trader/company-work', 'assignments');
  return ok(s);
};

/**
 * Add an external technician who is not on the platform yet. They go through
 * the full Individual verification pipeline; approval auto-provisions their account.
 * fields: { person: { name, email, phone, trade }, nationality, idProof, ukVisaWorkPermit, addressProof, certifications, defaultRate }
 */
export const onboardExternalWorker = (state, actor, fields) => {
  const [company, err] = companyOf(state, actor, 'team');
  if (err) return fail(state, err);
  const person = fields?.person || {};
  const email = String(person.email || '').trim().toLowerCase();
  if (!String(person.name || '').trim()) return fail(state, 'Enter the worker’s full name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && !String(person.phone || '').trim()) return fail(state, 'Enter an email address or mobile number.');
  if (email && state.users.some((u) => u.email.toLowerCase() === email)) return fail(state, 'This person already has a Local Workman account. Invite them from “Hire from the platform” instead.');
  if (!String(person.trade || '').trim()) return fail(state, 'Enter their trade role.');
  if (!fields.nationality) return fail(state, 'Choose the worker’s nationality.');
  const rate = Number(fields.defaultRate);
  if (!(rate > 0)) return fail(state, 'Enter an hourly rate above £0.');
  const [n, s0] = bump(state, 'ver');
  const id = `VER-${n}`;
  const base = { id, subject: 'external_worker', traderId: null, userId: null, companyId: company.id, accountType: 'sole_trader', person: { name: person.name.trim(), email, phone: String(person.phone || '').trim(), trade: person.trade.trim() }, attempts: 0, submittedAt: nowIso() };
  const draft = { ...buildPacket(fields, base), attempts: 1 };
  const { p, passed, ai } = screenAndRoute(s0, draft, { name: person.name });
  let s = upsertPacket(s0, p);
  const [rn, s1] = bump(s, 'rst');
  s = s1;
  const link = { id: `rst-${rn}`, companyId: company.id, workerUserId: null, workerTraderId: null, kind: 'external', status: 'pending_verification', verificationId: id, defaultRate: rate, name: base.person.name, email, trade: base.person.trade, invitedBy: actor.name, invitedAt: nowIso(), respondedAt: null };
  s = { ...s, rosterLinks: [link, ...(s.rosterLinks || [])] };
  if (passed) s = notify(s, adminIds(s), `${id}: external worker ${base.person.name} (${company.name}) passed AI screening`, `/admin/verification/${id}`, 'verification');
  return ok(audit(s, actor, 'External worker submitted for verification', `${base.person.name} (${company.name})`), { id, status: ai.status, flags: ai.flags });
};

/** Company fixes a flagged external-worker packet */
export const resubmitExternalWorker = (state, actor, packetId, fields) => {
  const [company, err] = companyOf(state, actor, 'team');
  if (err) return fail(state, err);
  const p = findPacket(state, packetId);
  if (!p || p.companyId !== company.id || p.subject !== 'external_worker') return fail(state, 'Verification packet not found.');
  if (!['ai_flagged', 'clarification'].includes(packetStage(p))) return fail(state, 'This packet is not waiting for changes.');
  const draft = { ...buildPacket(fields, p), attempts: (p.attempts || 1) + 1 };
  const { p: next, passed, ai } = screenAndRoute(state, draft, { name: p.person.name });
  let s = upsertPacket(state, next);
  if (passed) s = notify(s, adminIds(s), `${p.id}: external worker ${p.person.name} resubmitted`, `/admin/verification/${p.id}`, 'verification');
  s = notify(s, managersOf(s, company.id).filter((id) => id !== actor.id), passed ? `${p.person.name}'s documents passed AI screening and are with the verification team` : `${p.person.name}'s resubmitted documents still have ${ai.flags.length} issue${ai.flags.length === 1 ? '' : 's'}`, '/trader/workforce?tab=roster', 'verification');
  return ok(s, { status: ai.status, flags: ai.flags });
};

export const ASSIGNMENT_STATUSES = ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED', 'CANCELLED', 'REASSIGNED'];
const OPEN_ASSIGNMENT = ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'];

/**
 * Dispatch a customer job (jobId) or an internal work order (title + address)
 * to a team member or roster worker at an internal payout price.
 */
export const dispatchWork = (state, actor, { jobId, title, address, postcode, window, workerUserId, internalWorkerPrice, note }) => {
  const [company, err] = companyOf(state, actor, 'assign');
  if (err) return fail(state, err);
  const price = Number(internalWorkerPrice);
  if (!(price > 0)) return fail(state, 'Set the internal payout for this job (above £0).');
  const person = dispatchablePeople(state, company.id).find((x) => x.user.id === workerUserId);
  if (!person) return fail(state, 'Choose someone from your team or roster.');
  let job = null;
  if (jobId) {
    job = findJob(state, jobId);
    if (!job || job.traderId !== company.id) return fail(state, 'Job not found.');
    if (['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(job.stage)) return fail(state, 'Closed jobs cannot be dispatched.');
    if (job.proposal?.total && price > job.proposal.total) return fail(state, `The internal payout cannot be more than the ${formatGBP(job.proposal.total)} customer price.`);
  } else if (!String(title || '').trim() || !String(address || '').trim()) {
    return fail(state, 'Give the work order a title and an address.');
  }
  const [n, s0] = bump(state, 'wa');
  const a = {
    id: `WA-${n}`,
    jobId: job?.id || null,
    companyId: company.id,
    assignedWorkerId: person.user.id,
    kind: person.kind === 'team' ? 'team' : 'roster',
    title: job ? job.title : title.trim(),
    address: job ? job.address : address.trim(),
    postcode: job ? job.postcode : String(postcode || '').trim().toUpperCase(),
    window: job ? job.proposal?.arrival || job.preferredWindow : String(window || '').trim(),
    internalWorkerPrice: Math.round(price * 100) / 100,
    status: 'ASSIGNED',
    note: String(note || '').trim(),
    assignedBy: actor.name,
    assignedAt: nowIso(),
    completedAt: null,
  };
  let s = {
    ...s0,
    workAssignments: [a, ...(s0.workAssignments || []).map((x) => (job && x.jobId === job.id && OPEN_ASSIGNMENT.includes(x.status) ? { ...x, status: 'REASSIGNED' } : x))],
  };
  if (job) s = patchJob(s, job.id, (j) => withEvent({ ...j, assignedTo: person.user.id }, { timeline: `Dispatched to ${person.user.name} (${a.id})` }));
  if (person.user.id !== actor.id) s = notify(s, person.user.id, `${company.name} dispatched ${a.title} to you — ${formatGBP(a.internalWorkerPrice)} payout`, person.kind === 'team' && job ? `/trader/jobs/${job.id}` : '/trader/company-work', 'assignments');
  return ok(audit(s, actor, 'Dispatched work', `${a.id} → ${person.user.name} (${formatGBP(a.internalWorkerPrice)})`), a);
};

/** Worker accepts / declines / starts / completes; managers can complete or cancel */
export const updateAssignmentStatus = (state, actor, assignmentId, status) => {
  const a = (state.workAssignments || []).find((x) => x.id === assignmentId);
  if (!a) return fail(state, 'Assignment not found.');
  const isWorker = a.assignedWorkerId === actor.id;
  const isManager = actor.traderId === a.companyId && hasTraderPermission(actor, 'assign');
  const allowed = {
    ACCEPTED: isWorker && a.status === 'ASSIGNED',
    DECLINED: isWorker && a.status === 'ASSIGNED',
    IN_PROGRESS: isWorker && ['ASSIGNED', 'ACCEPTED'].includes(a.status),
    COMPLETED: (isWorker || isManager) && OPEN_ASSIGNMENT.includes(a.status),
    CANCELLED: isManager && OPEN_ASSIGNMENT.includes(a.status),
  }[status];
  if (!allowed) return fail(state, 'That status change is not available.');
  let s = {
    ...state,
    workAssignments: state.workAssignments.map((x) => (x.id === assignmentId ? { ...x, status, completedAt: status === 'COMPLETED' ? nowIso() : x.completedAt, updatedAt: nowIso() } : x)),
  };
  if (a.jobId && ['DECLINED', 'CANCELLED'].includes(status)) s = patchJob(s, a.jobId, (j) => withEvent({ ...j, assignedTo: null }, { timeline: `${a.id} ${status.toLowerCase()}` }));
  if (a.jobId && status === 'COMPLETED') s = patchJob(s, a.jobId, (j) => withEvent(j, { timeline: `Worker marked ${a.id} complete` }));
  const verb = { ACCEPTED: 'accepted', DECLINED: 'declined', IN_PROGRESS: 'started', COMPLETED: 'completed', CANCELLED: 'cancelled' }[status];
  if (isWorker) s = notify(s, managersOf(s, a.companyId), `${actor.name} ${verb} ${a.id}: ${a.title}${status === 'COMPLETED' && a.jobId ? ' — ready to invoice the customer' : ''}`, a.jobId ? `/trader/jobs/${a.jobId}` : '/trader/workforce', 'assignments');
  else s = notify(s, a.assignedWorkerId, `${a.id} was ${verb} by ${actor.name}`, '/trader/company-work', 'assignments');
  return ok(s);
};

// =====================================================================
// 4.5 Company community chat (channels, direct threads, files)
// =====================================================================

/** Companies whose workspace a user belongs to: their own company and any roster they are on */
export const workspacesFor = (state, user) => {
  if (user?.role !== 'trader') return [];
  const own = findTrader(state, user.traderId);
  const ids = [];
  if (isCompany(own)) ids.push(own.id);
  companiesForWorker(state, user.id).forEach((r) => !ids.includes(r.companyId) && ids.push(r.companyId));
  return ids.map((id) => findTrader(state, id)).filter(Boolean);
};

/** Workspace members: active team plus active roster workers */
export const communityMembers = (state, companyId) => {
  const team = activeTeamMembers(state, companyId);
  const roster = rosterFor(state, companyId)
    .filter((r) => r.status === 'active' && r.workerUserId)
    .map((r) => findUser(state, r.workerUserId))
    .filter((u) => u && u.status === 'active');
  return [...team, ...roster.filter((u) => !team.some((t) => t.id === u.id))];
};

export const channelsFor = (state, user, companyId) =>
  (state.companyChannels || []).filter((c) => c.companyId === companyId && (c.kind === 'channel' || c.members.includes(user.id)));

const inWorkspace = (state, user, companyId) => communityMembers(state, companyId).some((u) => u.id === user.id);

export const createChannel = (state, actor, companyId, { name, topic }) => {
  if (actor.traderId !== companyId || !hasTraderPermission(actor, 'team')) return fail(state, 'Only company managers can create channels.');
  const slug = String(name || '').trim().toLowerCase().replace(/^#/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slug.length < 2) return fail(state, 'Channel names need at least 2 letters or numbers.');
  if ((state.companyChannels || []).some((c) => c.companyId === companyId && c.kind === 'channel' && c.channelName === slug)) return fail(state, `#${slug} already exists.`);
  const [n, s0] = bump(state, 'ch');
  const ch = { id: `ch-${n}`, companyId, channelName: slug, kind: 'channel', topic: String(topic || '').trim(), members: [], createdBy: actor.id, createdAt: nowIso(), readBy: { [actor.id]: nowIso() }, messages: [] };
  return ok({ ...s0, companyChannels: [...(s0.companyChannels || []), ch] }, ch);
};

/** Open (or reuse) a direct thread with another workspace member */
export const openDirectThread = (state, actor, companyId, otherUserId) => {
  if (!inWorkspace(state, actor, companyId) || !inWorkspace(state, { id: otherUserId }, companyId)) return fail(state, 'You can only message people in this workspace.');
  if (otherUserId === actor.id) return fail(state, 'Choose someone else.');
  const existing = (state.companyChannels || []).find((c) => c.companyId === companyId && c.kind === 'dm' && c.members.includes(actor.id) && c.members.includes(otherUserId));
  if (existing) return ok(state, existing);
  const [n, s0] = bump(state, 'ch');
  const ch = { id: `dm-${n}`, companyId, channelName: 'dm', kind: 'dm', topic: '', members: [actor.id, otherUserId], createdBy: actor.id, createdAt: nowIso(), readBy: { [actor.id]: nowIso() }, messages: [] };
  return ok({ ...s0, companyChannels: [...(s0.companyChannels || []), ch] }, ch);
};

/** files: [{ name, size, type, dataUrl? }] (images may carry a downscaled data URL) */
export const postCommunityMessage = (state, actor, channelId, { text, files = [] }) => {
  const ch = (state.companyChannels || []).find((c) => c.id === channelId);
  if (!ch) return fail(state, 'Channel not found.');
  if (!inWorkspace(state, actor, ch.companyId) || (ch.kind === 'dm' && !ch.members.includes(actor.id))) return fail(state, 'You are not a member of this channel.');
  const body = String(text || '').trim();
  if (!body && !files.length) return fail(state, 'Write a message or attach a file.');
  if (files.length > 6) return fail(state, 'Attach up to 6 files at a time.');
  // Baseline platform safety filter + admin guidelines. Contact details are fine inside a company.
  const mod = moderateText(body, { rules: { abuse: true, contactLeak: false, offPlatform: false }, blockedPhrases: guidelinePhrases(state) });
  if (!mod.allowed) {
    const s = addFlag(state, { jobId: null, userId: actor.id, user: actor.name, role: actor.role, context: 'community', category: mod.category, trigger: mod.trigger, snippet: body.slice(0, 120) });
    return fail(s, `Not sent: this message breaks the platform safety rules (${mod.category}).`);
  }
  const m = { id: `cm-${rand()}`, senderId: actor.id, text: body, files: files.map((f) => ({ name: f.name, size: f.size || 0, type: f.type || '', dataUrl: f.dataUrl })), timestamp: nowIso() };
  let s = { ...state, companyChannels: state.companyChannels.map((c) => (c.id === channelId ? { ...c, messages: [...c.messages, m], readBy: { ...(c.readBy || {}), [actor.id]: m.timestamp } } : c)) };
  // @Full Name mentions notify that member
  const members = ch.kind === 'dm' ? ch.members.map((id) => findUser(s, id)).filter(Boolean) : communityMembers(s, ch.companyId);
  const mentioned = members.filter((u) => u.id !== actor.id && body.toLowerCase().includes(`@${u.name.toLowerCase()}`));
  const where = ch.kind === 'dm' ? 'a direct message' : `#${ch.channelName}`;
  if (mentioned.length) s = notify(s, mentioned.map((u) => u.id), `${actor.name} mentioned you in ${where}`, `/trader/community?c=${ch.id}`, 'community');
  if (ch.kind === 'dm') s = notify(s, ch.members.filter((id) => id !== actor.id && !mentioned.some((u) => u.id === id)), `${actor.name} sent you a direct message`, `/trader/community?c=${ch.id}`, 'community');
  return ok(s, m);
};

/** New members start with the existing history read */
const markWorkspaceRead = (state, companyId, userId) => ({
  ...state,
  companyChannels: (state.companyChannels || []).map((c) => (c.companyId === companyId && c.kind === 'channel' ? { ...c, readBy: { ...(c.readBy || {}), [userId]: nowIso() } } : c)),
});

export const markChannelRead = (state, actor, channelId) => {
  const ch = (state.companyChannels || []).find((c) => c.id === channelId);
  if (!ch || !inWorkspace(state, actor, ch.companyId) || (ch.kind === 'dm' && !ch.members.includes(actor.id))) return fail(state, 'Channel not found.');
  return ok({ ...state, companyChannels: (state.companyChannels || []).map((c) => (c.id === channelId ? { ...c, readBy: { ...(c.readBy || {}), [actor.id]: nowIso() } } : c)) });
};

export const channelUnread = (ch, userId) => {
  const last = ch.readBy?.[userId];
  return ch.messages.filter((m) => m.senderId !== userId && (!last || new Date(m.timestamp) > new Date(last))).length;
};

// =====================================================================
// 4.7B Three-party review mediation room
// =====================================================================

export const findReviewDispute = (state, id) => (state.reviewDisputes || []).find((d) => d.id === id);

/** customer | provider | mediator | null */
export const mediationPartyOf = (state, dispute, user) => {
  if (!dispute || !user) return null;
  if (user.role === 'admin') return adminDenied(state, user, 'disputes', 'read') ? null : 'mediator';
  if (user.role === 'customer' && dispute.customerId === user.id) return 'customer';
  if (user.role === 'trader' && user.traderId === dispute.providerId && hasTraderPermission(user, 'reviews')) return 'provider';
  return null;
};

export const reviewDisputesFor = (state, user) => (state.reviewDisputes || []).filter((d) => mediationPartyOf(state, d, user));

export const postMediationMessage = (state, actor, id, text) => {
  const d = findReviewDispute(state, id);
  const party = mediationPartyOf(state, d, actor);
  if (!party) return fail(state, 'You are not part of this mediation room.');
  if (d.status === 'closed') return fail(state, 'This mediation room is closed.');
  if (party === 'mediator') {
    const denied = adminDenied(state, actor, 'disputes', 'write');
    if (denied) return fail(state, denied);
  }
  const body = String(text || '').trim();
  if (!body) return fail(state, 'Write a message.');
  const mod = moderateText(body, { rules: state.settings.moderation, contactAllowed: true, blockedPhrases: guidelinePhrases(state) });
  if (!mod.allowed) return fail(state, `Not sent: ${mod.category}.`);
  const m = { id: `mm-${rand()}`, party, author: party === 'mediator' ? `${actor.name} (Mediator)` : actor.name, authorId: actor.id, at: nowIso(), text: body };
  let s = {
    ...state,
    reviewDisputes: state.reviewDisputes.map((x) => (x.id === id ? { ...x, mediatorId: party === 'mediator' && !x.mediatorId ? actor.id : x.mediatorId, mediationTranscript: [...x.mediationTranscript, m] } : x)),
  };
  const job = findJob(s, d.jobId);
  if (party !== 'customer') s = notify(s, d.customerId, `New message in mediation room ${id}`, `/customer/mediation/${id}`, 'reviews');
  if (party !== 'provider') s = notify(s, traderRecipients(s, job || { traderId: d.providerId }), `New message in mediation room ${id}`, `/trader/mediation/${id}`, 'reviews');
  if (party !== 'mediator' && d.mediatorId) s = notify(s, d.mediatorId, `${actor.name} replied in mediation room ${id}`, `/admin/mediation/${id}`, 'reviews');
  return ok(s, m);
};

export const MEDIATION_VERDICTS = {
  published: 'Uphold and publish',
  revised: 'Allow a revised review',
  removed: 'Remove or suppress',
};

/** Mediator's impartial verdict */
export const mediationVerdict = (state, admin, id, { verdict, note }) => {
  const denied = adminDenied(state, admin, 'disputes', 'approve');
  if (denied) return fail(state, denied);
  const d = findReviewDispute(state, id);
  if (!d || d.status === 'closed') return fail(state, 'This room is already closed.');
  if (!MEDIATION_VERDICTS[verdict]) return fail(state, 'Choose a verdict.');
  if (String(note || '').trim().length < 10) return fail(state, 'Explain the verdict to both parties (at least 10 characters).');
  const sys = { id: `mm-${rand()}`, party: 'system', author: 'Local Workman', at: nowIso(), text: `Verdict by ${admin.name}: ${MEDIATION_VERDICTS[verdict]}. ${String(note).trim()}` };
  let s = {
    ...state,
    reviewDisputes: state.reviewDisputes.map((x) =>
      x.id === id ? { ...x, mediatorId: x.mediatorId || admin.id, status: verdict === 'revised' ? 'awaiting_revision' : 'closed', finalVerdict: verdict, verdictNote: String(note).trim(), decidedAt: nowIso(), mediationTranscript: [...x.mediationTranscript, sys] } : x
    ),
  };
  if (verdict === 'published') s = publishReview(s, d.jobId);
  if (verdict === 'removed') s = patchJob(s, d.jobId, (j) => withEvent({ ...j, review: { ...j.review, status: 'removed' } }, { timeline: `Review removed after mediation (${id})` }));
  if (verdict === 'revised') s = patchJob(s, d.jobId, (j) => withEvent({ ...j, review: { ...j.review, status: 'REVISION_ALLOWED' } }, { timeline: `Customer invited to revise the review (${id})` }));
  const job = findJob(s, d.jobId);
  const text = verdict === 'revised' ? `Mediation ${id}: you can now post a revised review` : `Mediation ${id} closed — ${MEDIATION_VERDICTS[verdict].toLowerCase()}`;
  s = notify(s, d.customerId, text, `/customer/mediation/${id}`, 'reviews');
  s = notify(s, traderRecipients(s, job || { traderId: d.providerId }), verdict === 'revised' ? `Mediation ${id}: the customer may post a revised review` : `Mediation ${id} closed — ${MEDIATION_VERDICTS[verdict].toLowerCase()}`, `/trader/mediation/${id}`, 'reviews');
  return ok(audit(s, admin, `Mediation verdict: ${MEDIATION_VERDICTS[verdict]}`, `${id} / ${d.jobId}`));
};

/** After a "revised" verdict the customer posts the updated review; it publishes straight away */
export const reviseReview = (state, actor, id, { rating, text }) => {
  const d = findReviewDispute(state, id);
  if (!d || d.customerId !== actor.id) return fail(state, 'Mediation room not found.');
  if (d.status !== 'awaiting_revision') return fail(state, 'This review is not open for revision.');
  const r = Math.min(5, Math.max(1, Number(rating) || 0));
  if (!r) return fail(state, 'Choose a star rating.');
  if (String(text || '').trim().length < 10) return fail(state, 'Write at least a sentence about the job.');
  const mod = moderateText(text, { rules: state.settings.moderation, blockedPhrases: guidelinePhrases(state) });
  if (!mod.allowed) return fail(state, `Not posted: ${mod.category}.`);
  let s = publishReview(state, d.jobId, { rating: r, text: String(text).trim(), revised: true, revisedAt: nowIso() });
  s = { ...s, reviewDisputes: s.reviewDisputes.map((x) => (x.id === id ? { ...x, status: 'closed', mediationTranscript: [...x.mediationTranscript, { id: `mm-${rand()}`, party: 'system', author: 'Local Workman', at: nowIso(), text: `${actor.name} posted a revised ${r}★ review. Room closed.` }] } : x)) };
  const job = findJob(s, d.jobId);
  s = notify(s, traderRecipients(s, job || { traderId: d.providerId }), `${actor.name} posted a revised ${r}★ review after mediation`, '/trader/reviews', 'reviews');
  return ok(s);
};

// =====================================================================
// 4.7 Versioned admin AI policies (recommendation logic + moderation guidelines)
// =====================================================================

export const POLICY_TYPES = {
  ai_recommendation_logic: { label: 'AI recommendation logic', module: 'ai_rules' },
  ai_moderation_guidelines: { label: 'AI moderation guidelines', module: 'moderation' },
};

export const policyVersions = (state, policyType) => (state.adminPolicies || []).filter((p) => p.policyType === policyType).sort((a, b) => b.version - a.version);

/**
 * Publish a new version and make it live immediately (hot swap, no deploy).
 * activeRules: recommendation → { weights: {w1..w5}, nlRules }; guidelines → { document, fileName }
 */
export const publishPolicy = (state, admin, policyType, activeRules, note = '') => {
  const meta = POLICY_TYPES[policyType];
  if (!meta) return fail(state, 'Unknown policy type.');
  const denied = adminDenied(state, admin, meta.module, 'approve');
  if (denied) return fail(state, denied);
  let rules = activeRules;
  if (policyType === 'ai_recommendation_logic') {
    const w = { ...DEFAULT_WEIGHTS, ...(activeRules?.weights || {}) };
    if (Object.values(w).some((v) => !(Number(v) >= 0))) return fail(state, 'Weights must be 0 or more.');
    if (Object.values(w).reduce((a, v) => a + Number(v), 0) <= 0) return fail(state, 'At least one weight must be above 0.');
    rules = { weights: Object.fromEntries(Object.entries(w).map(([k, v]) => [k, Number(v)])), nlRules: String(activeRules?.nlRules || '') };
  } else {
    if (String(activeRules?.document || '').trim().length < 20) return fail(state, 'The guideline document looks empty.');
    rules = { document: String(activeRules.document), fileName: activeRules.fileName || `moderation-guidelines.md` };
  }
  const version = (policyVersions(state, policyType)[0]?.version || 0) + 1;
  const entry = { id: `pol-${rand()}`, policyType, version, status: 'active', activeRules: rules, note: String(note).trim(), updatedBy: admin.name, updatedAt: nowIso() };
  let s = {
    ...state,
    adminPolicies: [...(state.adminPolicies || []).map((p) => (p.policyType === policyType && p.status === 'active' ? { ...p, status: 'archived' } : p)), entry],
  };
  if (policyType === 'ai_recommendation_logic') s = { ...s, settings: { ...s.settings, aiWeights: rules.weights } };
  return ok(audit(s, admin, `Published ${meta.label} v${version}`, entry.note || '—'), entry);
};

/** Make an older version live again (recorded as a new version so history stays linear) */
export const rollbackPolicy = (state, admin, policyId) => {
  const p = (state.adminPolicies || []).find((x) => x.id === policyId);
  if (!p) return fail(state, 'Version not found.');
  return publishPolicy(state, admin, p.policyType, p.activeRules, `Rollback to v${p.version}`);
};

/** Admin-promoted placement for the Recommended slot (W5 boost) */
export const setTraderBoost = (state, admin, traderId, boost) => {
  const denied = adminDenied(state, admin, 'ai_rules', 'write');
  if (denied) return fail(state, denied);
  const t = findTrader(state, traderId);
  if (!t) return fail(state, 'Provider not found.');
  const s = { ...state, traders: state.traders.map((x) => (x.id === traderId ? { ...x, boost: !!boost } : x)) };
  return ok(audit(s, admin, boost ? 'Promoted placement on' : 'Promoted placement off', t.name));
};

// =====================================================================
// 4.8 Staff accounts and roles
// =====================================================================

export const staffUsers = (state) => state.users.filter((u) => u.role === 'admin');

export const adminCreateStaff = (state, admin, { name, email, roleId, reportsTo, departmentHead }) => {
  const denied = adminDenied(state, admin, 'staff', 'write');
  if (denied) return fail(state, denied);
  const mail = String(email || '').trim().toLowerCase();
  if (!String(name || '').trim()) return fail(state, 'Enter the staff member’s name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return fail(state, 'Enter a valid email address.');
  if (state.users.some((u) => u.email.toLowerCase() === mail)) return fail(state, 'Someone already uses this email.');
  const role = staffRolesOf(state).find((r) => r.id === roleId);
  if (!role) return fail(state, 'Choose a role.');
  if (role.id === SUPER_ADMIN_ROLE_ID && !isSuperAdmin(state, admin)) return fail(state, 'Only a Super Admin can create another Super Admin.');
  const user = {
    id: `u-${rand()}`,
    role: 'admin',
    adminRoleId: role.id,
    reportsTo: reportsTo || admin.id,
    departmentHead: !!departmentHead,
    name: name.trim(),
    email: mail,
    password: 'staff1234',
    mustChangePassword: true,
    phone: '',
    status: 'active',
    joined: nowIso(),
    warnings: 0,
    notificationPrefs: defaultNotificationPrefs(),
  };
  return ok(audit({ ...state, users: [...state.users, user] }, admin, 'Created staff account', `${user.name} — ${role.name}`), user);
};

export const adminUpdateStaff = (state, admin, userId, { roleId, reportsTo, departmentHead, status }) => {
  const denied = adminDenied(state, admin, 'staff', 'write');
  if (denied) return fail(state, denied);
  const u = findUser(state, userId);
  if (!u || u.role !== 'admin') return fail(state, 'Staff member not found.');
  if (userId === admin.id && (status === 'suspended' || (roleId && roleId !== u.adminRoleId))) return fail(state, 'You cannot change your own role or suspend yourself.');
  const supers = staffUsers(state).filter((x) => (x.adminRoleId || SUPER_ADMIN_ROLE_ID) === SUPER_ADMIN_ROLE_ID && x.status === 'active');
  const losingSuper = (u.adminRoleId || SUPER_ADMIN_ROLE_ID) === SUPER_ADMIN_ROLE_ID && ((roleId && roleId !== SUPER_ADMIN_ROLE_ID) || status === 'suspended');
  if (losingSuper && supers.length <= 1) return fail(state, 'There must always be at least one active Super Admin.');
  if (roleId === SUPER_ADMIN_ROLE_ID && !isSuperAdmin(state, admin)) return fail(state, 'Only a Super Admin can grant Super Admin.');
  if (reportsTo && reportsTo === userId) return fail(state, 'Someone cannot report to themselves.');
  if (reportsTo) {
    // Walk up from the new manager: reaching this person again would make a loop
    let cur = findUser(state, reportsTo);
    for (let i = 0; cur && i < 50; i += 1) {
      if (cur.id === userId) return fail(state, 'That would make a reporting loop. Choose someone outside their own team.');
      cur = cur.reportsTo ? findUser(state, cur.reportsTo) : null;
    }
    if (findUser(state, reportsTo)?.role !== 'admin') return fail(state, 'Choose a staff member to report to.');
  }
  const s = {
    ...state,
    users: state.users.map((x) =>
      x.id === userId
        ? { ...x, ...(roleId ? { adminRoleId: roleId } : {}), ...(reportsTo !== undefined ? { reportsTo } : {}), ...(departmentHead !== undefined ? { departmentHead: !!departmentHead } : {}), ...(status ? { status } : {}) }
        : x
    ),
  };
  return ok(audit(s, admin, 'Updated staff account', u.name));
};

/** Create or update a custom role. permissions: { [module]: { read, write, approve, export } } */
export const adminSaveRole = (state, admin, { id, name, department, permissions }) => {
  const denied = adminDenied(state, admin, 'staff', 'approve');
  if (denied) return fail(state, denied);
  if (!String(name || '').trim()) return fail(state, 'Give the role a name.');
  const roles = staffRolesOf(state);
  const existing = id ? roles.find((r) => r.id === id) : null;
  if (existing?.locked) return fail(state, 'The Super Admin role always has full access.');
  if (roles.some((r) => r.name.toLowerCase() === name.trim().toLowerCase() && r.id !== id)) return fail(state, 'A role with this name already exists.');
  const clean = Object.fromEntries(
    ADMIN_MODULES.map((m) => {
      const p = permissions?.[m.key] || {};
      // Anything beyond read implies read
      const any = !!(p.write || p.approve || p.export);
      return [m.key, { read: !!p.read || any, write: !!p.write, approve: !!p.approve, export: !!p.export }];
    })
  );
  const role = { id: existing?.id || `role-${rand()}`, name: name.trim(), department: String(department || '').trim() || 'General', permissions: clean };
  const s = { ...state, staffRoles: existing ? roles.map((r) => (r.id === role.id ? role : r)) : [...roles, role] };
  return ok(audit(s, admin, existing ? 'Updated staff role' : 'Created staff role', role.name), role);
};

export const adminDeleteRole = (state, admin, roleId) => {
  const denied = adminDenied(state, admin, 'staff', 'approve');
  if (denied) return fail(state, denied);
  const roles = staffRolesOf(state);
  const role = roles.find((r) => r.id === roleId);
  if (!role || role.locked) return fail(state, 'This role cannot be deleted.');
  if (staffUsers(state).some((u) => u.adminRoleId === roleId)) return fail(state, 'Move everyone off this role before deleting it.');
  return ok(audit({ ...state, staffRoles: roles.filter((r) => r.id !== roleId) }, admin, 'Deleted staff role', role.name));
};

// =====================================================================
// Hierarchy trees for the Super Admin (4.8)
// =====================================================================

/** Super Admin → department heads → staff, built from reportsTo */
export const internalTree = (state) => {
  const staff = staffUsers(state);
  const roles = staffRolesOf(state);
  const node = (u) => ({
    id: u.id,
    name: u.name,
    role: roles.find((r) => r.id === (u.adminRoleId || SUPER_ADMIN_ROLE_ID))?.name || 'Staff',
    department: roles.find((r) => r.id === (u.adminRoleId || SUPER_ADMIN_ROLE_ID))?.department || '',
    status: u.status,
    departmentHead: !!u.departmentHead,
    children: staff.filter((c) => c.reportsTo === u.id && c.id !== u.id).map(node),
  });
  const ids = new Set(staff.map((u) => u.id));
  return staff.filter((u) => !u.reportsTo || !ids.has(u.reportsTo)).map(node);
};

/** Company → managers (owner/admins) → engineers, hired providers and external workers */
export const enterpriseTree = (state) =>
  state.traders
    .filter((t) => isCompany(t))
    .map((t) => {
      const team = teamMembers(state, t.id).filter((u) => u.status !== 'removed');
      const activeJobs = (uid) => state.jobs.filter((j) => j.assignedTo === uid && !['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(j.stage)).length + (state.workAssignments || []).filter((a) => a.assignedWorkerId === uid && !a.jobId && OPEN_ASSIGNMENT.includes(a.status)).length;
      const managers = team.filter((u) => ['owner', 'admin'].includes(teamRoleOf(u)));
      const engineers = team.filter((u) => teamRoleOf(u) === 'engineer');
      const roster = rosterFor(state, t.id).map((r) => {
        const wt = r.workerTraderId ? findTrader(state, r.workerTraderId) : null;
        return { id: r.id, name: r.workerUserId ? findUser(state, r.workerUserId)?.name : r.name, kind: r.kind, status: r.status, verified: wt?.kyc === 'verified', activeJobs: r.workerUserId ? activeJobs(r.workerUserId) : 0, rate: r.defaultRate };
      });
      return {
        id: t.id,
        name: t.name,
        legalName: t.company?.legalName,
        kyc: t.kyc,
        subscription: t.subscription?.status,
        plan: planPrice(state, t),
        openJobs: state.jobs.filter((j) => j.traderId === t.id && !['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(j.stage)).length,
        managers: managers.map((u) => ({ id: u.id, name: u.name, teamRole: teamRoleOf(u), status: u.status, activeJobs: activeJobs(u.id) })),
        engineers: engineers.map((u) => ({ id: u.id, name: u.name, teamRole: 'engineer', status: u.status, activeJobs: activeJobs(u.id) })),
        roster,
      };
    });

