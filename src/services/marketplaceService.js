// Pure state transitions for the whole marketplace (acts as the mock REST/Socket backend).
// Every function takes the current state and returns { state, ok, error?, result? }.

import { CLOSED_STAGES, JOB_STAGES, QUOTABLE_STAGES } from '../constants/defaultState';
import { formatGBP } from '../utils/formatters';
import { daysBetween, isoAhead, nowIso } from '../utils/time';
import { categoryForLink, channelsFor, defaultNotificationPrefs } from '../constants/notificationChannels';
import { guidelinePhrases, moderateText } from './moderationService';
import { adminDenied, moduleForPatch } from './rbacService';

export const rand = () => Math.random().toString(36).slice(2, 9);

export const bump = (state, key) => {
  const n = (state.counters?.[key] || 1) + 0;
  return [n, { ...state, counters: { ...state.counters, [key]: n + 1 } }];
};

export const ok = (state, result) => ({ ok: true, state, result });
export const fail = (state, error, extra = {}) => ({ ok: false, state, error, ...extra });

export const findUser = (state, id) => state.users.find((u) => u.id === id);
export const findTrader = (state, id) => state.traders.find((t) => t.id === id);
export const findJob = (state, id) => state.jobs.find((j) => j.id === id);
export const traderOwner = (state, traderId) => findUser(state, findTrader(state, traderId)?.ownerId);
export const adminIds = (state) => state.users.filter((u) => u.role === 'admin').map((u) => u.id);

// ---------- trader accounts: sole trader vs limited company, with team roles ----------

export const ACCOUNT_TYPES = { sole_trader: 'Sole trader', company: 'Limited company' };

export const isCompany = (trader) => trader?.accountType === 'company';
export const TEAM_ROLES = { owner: 'Owner', admin: 'Admin', engineer: 'Engineer' };
export const TRADER_PERMISSIONS = [
  { key: 'leads', label: 'All leads & messages', help: 'View and reply to every company enquiry, quote and booked job.' },
  { key: 'assign', label: 'Assign team members', help: 'Assign or reassign open jobs across team seats.' },
  { key: 'storefront', label: 'Storefront & verification', help: 'Edit public profile details, services, postcodes and documents.' },
  { key: 'reviews', label: 'Customer reviews', help: 'Read customer ratings and publish public replies.' },
  { key: 'billing', label: 'Billing & subscription', help: 'Manage the £50/month Stripe subscription and payment card.' },
  { key: 'team', label: 'Team & access', help: 'Invite members, change seats and manage member permissions.' },
];
const ALL_TRUE_PERMS = Object.fromEntries(TRADER_PERMISSIONS.map((p) => [p.key, true]));
const ENGINEER_DEFAULT_PERMS = Object.fromEntries(TRADER_PERMISSIONS.map((p) => [p.key, false]));
export const DEFAULT_ROLE_PERMISSIONS = {
  owner: ALL_TRUE_PERMS,
  admin: ALL_TRUE_PERMS,
  engineer: ENGINEER_DEFAULT_PERMS,
};
// Companies House: 8 digits, or 2 letters + 6 digits (SC, NI, OC…). VAT: GB + 9 or 12 digits.
export const COMPANY_NUMBER_RE = /^(?:[A-Z]{2}\d{6}|\d{8})$/i;
export const VAT_NUMBER_RE = /^(?:GB)?\d{9}(?:\d{3})?$/i;
// Verification asks for different evidence per account type
export const REQUIRED_DOCS = {
  sole_trader: ['Photo ID', 'Proof of address', 'Trade certification', 'Insurance'],
  company: ['Director ID', 'Trade certification', 'Insurance'],
};

export const teamRoleOf = (user) => (user?.role === 'trader' ? user.teamRole || 'owner' : null);
export const memberPermissions = (user) => {
  const role = teamRoleOf(user);
  if (!role) return {};
  if (role === 'owner') return { ...ALL_TRUE_PERMS };
  const base = DEFAULT_ROLE_PERMISSIONS[role] || ENGINEER_DEFAULT_PERMS;
  return { ...base, ...(user.permissions || {}) };
};
export const hasTraderPermission = (user, perm) => {
  if (user?.role !== 'trader' || user.status !== 'active') return false;
  const role = teamRoleOf(user);
  if (role === 'owner') return true;
  return !!memberPermissions(user)[perm];
};
export const accessSummary = (user) => {
  const role = teamRoleOf(user);
  if (role === 'owner') return 'Full access';
  const perms = memberPermissions(user);
  const count = TRADER_PERMISSIONS.filter((p) => perms[p.key]).length;
  if (count === TRADER_PERMISSIONS.length) return 'Full business access';
  if (count === 0) return 'Assigned jobs only';
  return `${count} of ${TRADER_PERMISSIONS.length} permissions`;
};
/** Owner and company admins run the business: storefront, billing, team, all leads */
export const canManageBusiness = (user) => ['owner', 'admin'].includes(teamRoleOf(user));
export const teamMembers = (state, traderId) => state.users.filter((u) => u.role === 'trader' && u.traderId === traderId);

/** Members of a trader account who can currently sign in (owner plus active team) */
export const activeTeamMembers = (state, traderId) => teamMembers(state, traderId).filter((u) => u.status === 'active');

/** Who at the trading business hears about a job: managers with leads access, plus the assigned engineer */
export const traderRecipients = (state, jobOrRef) => {
  const traderId = jobOrRef?.traderId;
  const managers = teamMembers(state, traderId)
    .filter((u) => hasTraderPermission(u, 'leads') && u.status === 'active')
    .map((u) => u.id);
  const assigned = jobOrRef?.assignedTo ? [jobOrRef.assignedTo] : [];
  return [...new Set([...managers, ...assigned])];
};

/** Jobs a user may see: customers their own, managers/lead-access the whole business, engineers only assigned work */
export const visibleJobsFor = (state, user) => {
  if (!user) return [];
  if (user.role === 'admin') return state.jobs;
  if (user.role === 'customer') return state.jobs.filter((j) => j.customerId === user.id);
  const mine = state.jobs.filter((j) => j.traderId === user.traderId);
  return hasTraderPermission(user, 'leads') ? mine : mine.filter((j) => j.assignedTo === user.id);
};

// ---------- subscription helpers ----------

export const effectiveSubscription = (trader, settings) => {
  const sub = trader?.subscription;
  if (!sub) return 'incomplete';
  if (sub.status === 'past_due' && sub.pastDueSince) {
    return daysBetween(sub.pastDueSince) > (settings?.graceDays ?? 7) ? 'paused' : 'past_due';
  }
  return sub.status;
};

export const graceDaysLeft = (trader, settings) => {
  const sub = trader?.subscription;
  if (!sub?.pastDueSince) return null;
  return Math.max(0, Math.ceil((settings?.graceDays ?? 7) - daysBetween(sub.pastDueSince)));
};

/** Monthly plan price: Individual (Tier 1) or Company (Tier 2) */
export const planKeyOf = (trader) => (trader?.accountType === 'company' ? 'company' : 'individual');
export const planPrice = (state, trader) => {
  const plans = state.settings?.plans || {};
  return Number(plans[planKeyOf(trader)] ?? state.settings?.subscriptionPrice ?? 50);
};

/** Annual billing: 12 months at the monthly price less the admin discount (default 16%) */
export const annualDiscountPct = (state) => Number(state.settings?.annualDiscountPct ?? 16);
export const intervalOf = (trader) => (trader?.subscription?.interval === 'year' ? 'year' : 'month');
export const planCharge = (state, trader, interval = intervalOf(trader)) => {
  const monthly = planPrice(state, trader);
  return interval === 'year' ? Math.round(monthly * 12 * (1 - annualDiscountPct(state) / 100) * 100) / 100 : monthly;
};
const periodDays = (interval) => (interval === 'year' ? 365 : 30);
const vatOf = (amount) => Math.round((amount / 6) * 100) / 100;

// Spec 4.3: only accounts that passed both verification levels appear in public search.
// Accounts a company provisioned for an external worker are never listed on their own.
export const isTraderListed = (state, trader) => {
  if (!trader || trader.suspended) return false;
  if (trader.kyc !== 'verified' || trader.provisionedBy) return false;
  const owner = findUser(state, trader.ownerId);
  if (owner && owner.status !== 'active') return false;
  return ['active', 'past_due'].includes(effectiveSubscription(trader, state.settings));
};

// ---------- generic helpers ----------

// Each notification records the category and the channels it went out on
// (dashboard, WhatsApp, email, SMS) from the recipient's preference matrix.
export const notify = (state, userIds, text, link, category) => {
  const ids = (Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean);
  if (!ids.length) return state;
  let s = state;
  const cat = category || categoryForLink(link, text);
  const added = ids.map((userId) => {
    const [n, s2] = bump(s, 'notif');
    s = s2;
    return { id: `n${n}`, userId, text, link, at: nowIso(), read: false, category: cat, channels: channelsFor(findUser(s, userId), cat) };
  });
  return { ...s, notifications: [...added, ...s.notifications].slice(0, 300) };
};

export const audit = (state, actor, action, target) => {
  const [n, s] = bump(state, 'audit');
  return {
    ...s,
    auditLog: [{ id: `AUD-${n}`, at: nowIso(), actor: actor?.name || 'System', action, target }, ...s.auditLog].slice(0, 500),
  };
};

export const addFlag = (state, flag) => {
  const [n, s] = bump(state, 'mod');
  const entry = { id: `MOD-${n}`, at: nowIso(), status: 'Open', ...flag };
  const s2 = { ...s, moderationQueue: [entry, ...s.moderationQueue] };
  return notify(s2, adminIds(s2), `AI flag ${entry.id}: ${entry.category} — ${entry.user}`, '/admin/moderation');
};

export const patchJob = (state, jobId, fn) => ({
  ...state,
  jobs: state.jobs.map((j) => (j.id === jobId ? { ...fn(j), updatedAt: nowIso() } : j)),
});

export const message = (sender, author, text, kind = 'text', extra = {}) => ({
  id: `m-${rand()}`,
  sender,
  author,
  at: nowIso(),
  text,
  kind,
  ...extra,
});

export const withEvent = (job, { msg, timeline }) => ({
  ...job,
  messages: msg ? [...job.messages, msg] : job.messages,
  timeline: timeline ? [...(job.timeline || []), { at: nowIso(), text: timeline }] : job.timeline,
});

export const actorParty = (state, job, actor) => {
  if (!actor) return null;
  if (actor.role === 'admin') return 'admin';
  if (actor.role === 'customer' && job.customerId === actor.id) return 'customer';
  if (actor.role === 'trader' && actor.traderId === job.traderId && (hasTraderPermission(actor, 'leads') || job.assignedTo === actor.id)) return 'trader';
  return null;
};

const contactAllowedFor = (state, job) =>
  state.settings.moderation.allowContactAfterBooking &&
  ['SCHEDULED', 'WORK COMPLETED', 'PAID & CLOSED'].includes(job?.stage);

// Moderate free text; on violation, log a flag and return a failure
export const moderateOrFlag = (state, actor, text, { jobId = null, context = 'chat', contactAllowed = false } = {}) => {
  const res = moderateText(text, { rules: state.settings.moderation, contactAllowed, blockedPhrases: guidelinePhrases(state) });
  if (res.allowed) return null;
  let s = addFlag(state, {
    jobId,
    userId: actor?.id || null,
    user: actor?.name || 'Unknown',
    role: actor?.role || 'guest',
    context,
    category: res.category,
    trigger: res.trigger,
    snippet: String(text).slice(0, 120),
  });
  // Strike system: each block is a strike; the 3rd escalates to the Super Admin queue
  const strikes = (findUser(s, actor?.id)?.moderationStrikes || 0) + 1;
  if (actor?.id) {
    s = { ...s, users: s.users.map((u) => (u.id === actor.id ? { ...u, moderationStrikes: strikes } : u)) };
    s = notify(s, actor.id, `System warning ${Math.min(strikes, MAX_STRIKES)} of ${MAX_STRIKES}: a ${context === 'chat' ? 'message' : context} was blocked (${res.category}). Keep contact and payment on Local Workman.`, actor.role === 'trader' ? '/trader' : '/customer');
  }
  if (actor?.id && strikes === MAX_STRIKES) {
    s = addFlag(s, {
      jobId,
      userId: actor.id,
      user: actor.name,
      role: actor.role,
      context: 'behaviour',
      category: 'Repeat offender',
      trigger: `${strikes} blocked messages`,
      snippet: 'Escalated automatically after the third moderation strike.',
    });
  }
  return fail(s, `Not sent: ${MOD_REASON[res.category] || res.category}.`, { moderation: { ...res, strikes, maxStrikes: MAX_STRIKES } });
};

export const MAX_STRIKES = 3;
// Plain-language reasons shown to the sender
const MOD_REASON = {
  'Contact Leakage': 'phone numbers and email addresses are shared automatically once a booking is locked',
  'Anti-Circumvention': 'links, other apps and off-platform payment are not allowed, so you stay covered by Local Workman',
  'Profanity / Harassment': 'it contains abusive language',
  'Guideline breach': 'it breaks the Local Workman content guidelines',
};

// ---------- auth ----------

export const authenticate = (state, { email, password }) => {
  const user = state.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!user || user.password !== password) return fail(state, 'Email or password is incorrect.');
  if (user.status === 'suspended') return fail(state, 'This account has been suspended. Contact support@localworkman.co.uk.');
  if (user.status === 'removed') return fail(state, 'This login was removed by your company admin.');
  return ok(state, user);
};

// UK mobile reduced to its national digits, so 07700…, +44 7700… and 7700… all match
const phoneKey = (p) => String(p || '').replace(/\D/g, '').replace(/^44/, '').replace(/^0/, '');

export const authenticatePhone = (state, { phone }) => {
  const digits = phoneKey(phone);
  const user = state.users.find((u) => phoneKey(u.phone) === digits);
  // code lets the sign-in modal turn an unknown customer number into a sign-up instead of an error
  if (!user) return fail(state, 'No account found for that mobile number. Create one below.', { code: 'not_found' });
  if (user.status === 'suspended') return fail(state, 'This account has been suspended.');
  return ok(state, user);
};

export const registerAccount = (state, data) => {
  const email = String(data.email || '').trim().toLowerCase();
  // Customers can join with a verified mobile alone (SMS code in the sign-in modal): no email or password
  const phoneOnly = data.role !== 'trader' && !email && !!phoneKey(data.phone);
  if (!data.name?.trim()) return fail(state, 'Please enter your name.');
  if (phoneOnly) {
    if (state.users.some((u) => phoneKey(u.phone) === phoneKey(data.phone))) return fail(state, 'An account already uses this mobile number — sign in instead.');
  } else {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(state, 'Enter a valid email address.');
    if (String(data.password || '').length < 8) return fail(state, 'Password must be at least 8 characters.');
    if (state.users.some((u) => u.email.toLowerCase() === email)) return fail(state, 'An account with this email already exists — sign in instead.');
  }
  const accountType = data.accountType === 'company' ? 'company' : 'sole_trader';
  if (data.role === 'trader' && accountType === 'company') {
    if (!data.legalName?.trim()) return fail(state, 'Enter the registered company name.');
    if (!COMPANY_NUMBER_RE.test(String(data.companyNumber || '').replace(/\s/g, ''))) return fail(state, 'Enter the 8-character Companies House number, like 09481276 or SC123456.');
    if (data.vatNumber?.trim() && !VAT_NUMBER_RE.test(data.vatNumber.replace(/\s/g, ''))) return fail(state, 'VAT numbers look like GB123456789.');
  }

  const userId = `u-${rand()}`;
  const user = {
    id: userId,
    role: data.role === 'trader' ? 'trader' : 'customer',
    ...(data.role === 'trader' ? { teamRole: 'owner' } : {}),
    name: data.name.trim(),
    email,
    password: data.password,
    phone: data.phone?.trim() || '',
    status: 'active',
    joined: nowIso(),
    warnings: 0,
    addresses: data.postcode
      ? [{ id: 'a1', label: 'Home', line: data.address?.trim() || '', postcode: data.postcode.trim().toUpperCase(), isDefault: true }]
      : [],
    notifyPrefs: { email: true, sms: true, push: true },
    notificationPrefs: data.notificationPrefs || defaultNotificationPrefs(),
  };

  let s = { ...state, users: [...state.users, user] };

  if (user.role === 'trader') {
    const traderId = `t-${rand()}`;
    const cat = state.categories.find((c) => c.id === data.categoryId) || state.categories[0];
    user.traderId = traderId;
    const trader = {
      id: traderId,
      ownerId: userId,
      accountType,
      company:
        accountType === 'company'
          ? {
              legalName: data.legalName.trim(),
              companyNumber: data.companyNumber.replace(/\s/g, '').toUpperCase(),
              vatNumber: data.vatNumber?.replace(/\s/g, '').toUpperCase() || '',
              registeredAddress: data.registeredAddress?.trim() || '',
            }
          : null,
      invites: [],
      name: data.businessName?.trim() || (accountType === 'company' ? data.legalName.trim() : `${user.name} Trades`),
      category: cat.name,
      categoryIds: [cat.id],
      area: data.postcode ? `${state.city.split(',')[0]}, ${data.postcode.toUpperCase()}` : state.city,
      postcodes: data.postcode ? [data.postcode.trim().toUpperCase().split(' ')[0]] : [],
      cert: '',
      insurance: '',
      rating: 0,
      reviews: 0,
      nlp: 75,
      avgReplyMins: 30,
      reliability: 85,
      distance: Number((1 + Math.random() * 8).toFixed(1)),
      callout: '£60',
      phone: user.phone,
      verified: false,
      kyc: 'pending',
      suspended: false,
      radius: 10,
      x: 20 + Math.round(Math.random() * 60),
      y: 20 + Math.round(Math.random() * 60),
      bio: '',
      services: [],
      documents: [],
      certifications: [],
      boost: false,
      subscription: { status: 'incomplete', startedOn: null, renewsOn: null, pastDueSince: null, cancelAtPeriodEnd: false, card: null, invoices: [] },
      reviewReplies: {},
    };
    s = { ...s, users: s.users.map((u) => (u.id === userId ? user : u)), traders: [...s.traders, trader] };
    s = notify(s, adminIds(s), `New trader sign-up: ${trader.name} (KYC pending)`, `/admin/traders/${traderId}`);
  }
  return ok(s, user);
};

export const updateUserProfile = (state, actor, fields) => {
  const s = {
    ...state,
    users: state.users.map((u) =>
      u.id === actor.id
        ? {
            ...u,
            name: fields.name?.trim() || u.name,
            phone: fields.phone ?? u.phone,
            notifyPrefs: fields.notifyPrefs || u.notifyPrefs,
            notificationPrefs: fields.notificationPrefs || u.notificationPrefs,
            ...(fields.password ? { password: fields.password } : {}),
          }
        : u
    ),
  };
  return ok(s);
};

export const saveAddresses = (state, actor, addresses) =>
  ok({ ...state, users: state.users.map((u) => (u.id === actor.id ? { ...u, addresses } : u)) });

// ---------- job lifecycle ----------

export const createJobRequest = (state, actor, data) => {
  if (actor?.role !== 'customer') return fail(state, 'Only customer accounts can request quotes.');
  const trader = findTrader(state, data.traderId);
  if (!trader) return fail(state, 'Please choose a trader.');
  if (!isTraderListed(state, trader)) return fail(state, `${trader.name} is not accepting new requests right now.`);
  if (!data.description?.trim() || data.description.trim().length < 10) return fail(state, 'Describe the job in at least 10 characters.');

  const blocked = moderateOrFlag(state, actor, `${data.title || ''} ${data.description}`, { context: 'job description' });
  if (blocked) return blocked;

  const [n, s0] = bump(state, 'job');
  const id = `JOB-${n}`;
  const category = data.category || trader.category;
  const title = data.title?.trim() || `${data.subService || category} request`;
  const job = {
    id,
    title,
    category,
    description: data.description.trim(),
    customerId: actor.id,
    customer: actor.name,
    traderId: trader.id,
    traderName: trader.name,
    postcode: data.postcode?.trim().toUpperCase() || '',
    address: data.address?.trim() || '',
    urgency: data.urgency,
    preferredWindow: data.preferredWindow,
    distance: `${trader.distance} miles`,
    stage: 'NEW INQUIRY',
    createdAt: nowIso(),
    updatedAt: nowIso(),
    photos: data.photos || [],
    proposal: null,
    quoteHistory: [],
    invoice: null,
    klarna: { option: 'paynow', status: 'UNPAID', ref: '', paidAt: null, payoutStatus: null },
    review: null,
    dispute: null,
    messages: [message('customer', actor.name, data.description.trim())],
    timeline: [{ at: nowIso(), text: 'Job request submitted' }],
  };
  let s = { ...s0, jobs: [job, ...s0.jobs] };
  s = notify(s, traderRecipients(s, { traderId: trader.id }), `New job request from ${actor.name} — ${title}`, `/trader/jobs/${id}`);
  // The customer opted in: the request also goes on the leads board for other traders in the trade
  if (data.shareAsLead) s = publishLead(s, actor, job);
  return ok(s, job);
};

// ---------- pay-per-lead marketplace ----------
// Customers' posted requests become leads. Traders see the job, area and budget
// for free, then pay a one-off price from their lead wallet to unlock the
// customer's name, exact address and a job room. At most LEAD_MAX_BUYERS
// traders can unlock one lead, so customers are never flooded.

export const LEAD_MAX_BUYERS = 4;
/** Every trader business starts with this much lead credit */
export const LEAD_WELCOME_CREDIT = 20;
export const LEAD_TOPUPS = [
  { amount: 25, bonus: 0 },
  { amount: 50, bonus: 5, popular: true },
  { amount: 100, bonus: 15 },
];
/** Price bands by estimated job value: [up to £, lead price £, label] */
export const LEAD_PRICE_BANDS = [
  [250, 4, 'Small jobs up to £250'],
  [750, 7, 'Jobs £250 to £750'],
  [2000, 11, 'Jobs £750 to £2,000'],
  [6000, 16, 'Projects £2,000 to £6,000'],
  [Infinity, 22, 'Projects over £6,000'],
];
const CATEGORY_ESTIMATE = [
  [/loft|extension|build|roof|kitchen/i, 6500],
  [/boiler/i, 280],
  [/electric|niceic/i, 420],
  [/plumb|heating/i, 360],
  [/security|lock/i, 180],
];

export const estimateJobValue = (category, urgency) => {
  const base = CATEGORY_ESTIMATE.find(([re]) => re.test(category || ''))?.[1] || 240;
  return /^emergency/i.test(urgency || '') ? Math.round(base * 1.35) : base;
};

export const budgetBand = (value) => {
  const v = Number(value) || 0;
  const r = (n) => (n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10);
  return `${formatGBP(r(v * 0.75)).replace(/\.00$/, '')} to ${formatGBP(r(v * 1.3)).replace(/\.00$/, '')}`;
};

export const leadPriceFor = (lead) => {
  const v = Number(lead?.estValue) || 300;
  let price = LEAD_PRICE_BANDS.find(([cap]) => v <= cap)[1];
  if (/^emergency/i.test(lead?.urgency || '')) price += 3;
  else if (/^urgent/i.test(lead?.urgency || '')) price += 2;
  return price;
};

export const leadWalletOf = (trader) => Number(trader?.leadWallet ?? LEAD_WELCOME_CREDIT);
export const leadBuyersOf = (lead) => lead?.buyers || [];
export const leadIsOpen = (lead) => lead?.status === 'open' && leadBuyersOf(lead).length < (lead.maxBuyers || LEAD_MAX_BUYERS);
export const traderOwnsLead = (lead, traderId) =>
  lead?.directTraderId === traderId || leadBuyersOf(lead).some((b) => b.traderId === traderId);

const districtOf = (postcode = '') => String(postcode).trim().toUpperCase().split(/\s+/)[0] || '';

const publishLead = (state, actor, job) => {
  const [n, s] = bump(state, 'lead');
  const estValue = estimateJobValue(job.category, job.urgency);
  const area = (job.address || '').split(',').pop()?.trim() || '';
  const lead = {
    id: `LEAD-${n}`,
    jobId: job.id,
    customerId: actor.id,
    customer: actor.name,
    category: job.category,
    title: job.title,
    description: job.description,
    area,
    district: districtOf(job.postcode),
    postcode: job.postcode,
    address: job.address,
    urgency: job.urgency,
    preferredWindow: job.preferredWindow,
    photos: (job.photos || []).length,
    estValue,
    verifiedPhone: !!actor.phone,
    postedAt: nowIso(),
    directTraderId: job.traderId,
    maxBuyers: LEAD_MAX_BUYERS,
    buyers: [],
    status: 'open',
  };
  return { ...s, leads: [lead, ...(s.leads || [])] };
};

const patchTrader = (state, traderId, fn) => ({
  ...state,
  traders: state.traders.map((t) => (t.id === traderId ? fn(t) : t)),
});

export const traderTopUpLeads = (state, actor, amount) => {
  if (actor?.role !== 'trader') return fail(state, 'Only trader accounts can buy lead credit.');
  if (!canManageBusiness(actor)) return fail(state, 'Ask your account owner or admin to top up lead credit.');
  const pack = LEAD_TOPUPS.find((p) => p.amount === Number(amount));
  if (!pack) return fail(state, 'Choose a top-up amount.');
  const trader = findTrader(state, actor.traderId);
  if (!trader?.subscription?.card) return fail(state, 'Add a payment card in Billing before topping up.');
  const credit = pack.amount + pack.bonus;
  const balance = leadWalletOf(trader) + credit;
  let s = patchTrader(state, trader.id, (t) => ({
    ...t,
    leadWallet: balance,
    leadLedger: [{ at: nowIso(), kind: 'topup', amount: credit, note: `Top-up ${formatGBP(pack.amount)}${pack.bonus ? ` + ${formatGBP(pack.bonus)} bonus` : ''}` }, ...(t.leadLedger || [])].slice(0, 100),
  }));
  s = audit(s, actor, 'Topped up lead credit', `${trader.name} (${formatGBP(credit)})`);
  return ok(s, { balance, credit });
};

export const traderBuyLead = (state, actor, leadId) => {
  if (actor?.role !== 'trader') return fail(state, 'Only trader accounts can unlock leads.');
  if (!hasTraderPermission(actor, 'leads')) return fail(state, 'Your role cannot unlock leads. Ask your account owner.');
  const trader = findTrader(state, actor.traderId);
  if (!trader || trader.suspended) return fail(state, 'Your business account cannot unlock leads right now.');
  const lead = (state.leads || []).find((l) => l.id === leadId);
  if (!lead) return fail(state, 'This lead is no longer available.');
  if (traderOwnsLead(lead, trader.id)) return fail(state, 'You already have this lead.');
  if (!leadIsOpen(lead)) return fail(state, 'This lead has already been taken by the maximum number of traders.');
  const price = leadPriceFor(lead);
  const wallet = leadWalletOf(trader);
  if (wallet < price) return fail(state, `This lead costs ${formatGBP(price)}. Top up your lead credit to unlock it.`, { needsTopUp: true });

  const [n, s0] = bump(state, 'job');
  const id = `JOB-${n}`;
  const job = {
    id,
    title: lead.title,
    category: lead.category,
    description: lead.description,
    customerId: lead.customerId,
    customer: lead.customer,
    traderId: trader.id,
    traderName: trader.name,
    postcode: lead.postcode,
    address: lead.address,
    urgency: lead.urgency,
    preferredWindow: lead.preferredWindow,
    distance: `${trader.distance} miles`,
    stage: 'NEW INQUIRY',
    source: 'lead',
    leadId: lead.id,
    leadPrice: price,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    photos: [],
    proposal: null,
    quoteHistory: [],
    invoice: null,
    klarna: { option: 'paynow', status: 'UNPAID', ref: '', paidAt: null, payoutStatus: null },
    review: null,
    dispute: null,
    messages: [message('customer', lead.customer, lead.description)],
    timeline: [
      { at: lead.postedAt, text: 'Request posted to the leads board' },
      { at: nowIso(), text: `Lead unlocked by ${trader.name}` },
    ],
  };
  const balance = wallet - price;
  let s = { ...s0, jobs: [job, ...s0.jobs] };
  s = {
    ...s,
    leads: s.leads.map((l) => {
      if (l.id !== lead.id) return l;
      const buyers = [...leadBuyersOf(l), { traderId: trader.id, at: nowIso(), price }];
      return { ...l, buyers, status: buyers.length >= (l.maxBuyers || LEAD_MAX_BUYERS) ? 'filled' : 'open' };
    }),
  };
  s = patchTrader(s, trader.id, (t) => ({
    ...t,
    leadWallet: balance,
    leadLedger: [{ at: nowIso(), kind: 'unlock', amount: -price, note: `${lead.id}: ${lead.title}`, jobId: id }, ...(t.leadLedger || [])].slice(0, 100),
  }));
  s = notify(s, lead.customerId, `${trader.name} is interested in your request "${lead.title}" and will send a quote`, `/customer/jobs/${id}`);
  s = audit(s, actor, 'Unlocked lead', `${lead.id} → ${id} (${formatGBP(price)})`);
  return ok(s, { job, balance, price });
};

export const sendJobMessage = (state, actor, jobId, text, attachments = []) => {
  const job = findJob(state, jobId);
  const party = actorParty(state, job, actor);
  if (!job || !party) return fail(state, 'You do not have access to this job.');
  if (['CANCELLED', 'DECLINED'].includes(job.stage) && party !== 'admin') return fail(state, 'This conversation is closed.');
  const trimmed = String(text || '').trim();
  const files = (attachments || []).slice(0, 4);
  if (!trimmed && !files.length) return fail(state, 'Message is empty.');
  if (trimmed.length > 2000) return fail(state, 'Messages can be up to 2,000 characters.');
  if (party !== 'admin' && trimmed) {
    const blocked = moderateOrFlag(state, actor, trimmed, { jobId, context: 'chat', contactAllowed: contactAllowedFor(state, job) });
    if (blocked) return blocked;
  }
  const author = party === 'trader' ? job.traderName : party === 'admin' ? 'Local Workman Support' : actor.name;
  const extra = { authorId: actor.id, ...(files.length ? { attachments: files } : {}) };
  let s = patchJob(state, jobId, (j) => ({
    ...withEvent(j, { msg: message(party, author, trimmed, 'text', extra) }),
    reads: { ...(j.reads || {}), [party]: nowIso() },
  }));
  const recipient = party === 'customer' ? traderRecipients(s, job) : party === 'trader' ? job.customerId : [job.customerId, ...traderRecipients(s, job)];
  const link = (role) => `/${role}/jobs/${jobId}`;
  const preview = trimmed ? `“${trimmed.slice(0, 60)}”` : `sent ${files.length} attachment${files.length === 1 ? '' : 's'}`;
  if (party === 'customer') s = notify(s, recipient, `${actor.name}: ${preview}`, link('trader'));
  else if (party === 'trader') s = notify(s, recipient, `${job.traderName}: ${preview}`, link('customer'));
  else {
    s = notify(s, job.customerId, `Support message on ${jobId}`, link('customer'));
    s = notify(s, traderRecipients(s, job), `Support message on ${jobId}`, link('trader'));
  }
  return ok(s);
};

export const traderSendQuote = (state, actor, jobId, { base, parts, arrival, notes }) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'trader') return fail(state, 'You do not have access to this job.');
  if (!QUOTABLE_STAGES.includes(job.stage)) return fail(state, 'Quotes can only be sent before the booking is locked.');
  const b = Math.max(0, Number(base) || 0);
  const p = Math.max(0, Number(parts) || 0);
  const total = Math.round((b + p) * 100) / 100;
  if (total <= 0) return fail(state, 'Quote total must be more than £0.');
  if (!String(arrival || '').trim()) return fail(state, 'Choose an arrival window.');
  if (notes?.trim()) {
    const blocked = moderateOrFlag(state, actor, notes, { jobId, context: 'quote notes' });
    if (blocked) return blocked;
  }

  const version = (job.proposal?.version || 0) + 1;
  const prevTotal = job.proposal?.total;
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      {
        ...j,
        stage: 'IN NEGOTIATION',
        proposal: { version, base: b, parts: p, total, arrival: arrival.trim(), notes: notes?.trim() || '', status: 'SENT', counter: null },
        quoteHistory: [...(j.quoteHistory || []), { version, by: 'trader', type: 'quote', total, at: nowIso() }],
      },
      {
        msg: message('trader', j.traderName, `Formal proposal v${version} sent: ${formatGBP(total)} inc. VAT — arrival ${arrival.trim()}.`, 'proposal'),
        timeline: `Quote v${version} sent — ${formatGBP(total)}`,
      }
    )
  );
  s = notify(s, job.customerId, `${job.traderName} sent ${version > 1 ? 'a revised' : 'a'} quote for ${formatGBP(total)}`, `/customer/jobs/${jobId}`);

  // Fraud & anomaly flag: unusual price jump between versions
  const pct = state.settings.moderation.priceAnomalyPct || 50;
  if (prevTotal && total > prevTotal * (1 + pct / 100)) {
    s = addFlag(s, {
      jobId,
      userId: actor.id,
      user: job.traderName,
      role: 'trader',
      context: 'pricing',
      category: 'Price Anomaly',
      trigger: `Quote rose ${Math.round((total / prevTotal - 1) * 100)}% (${formatGBP(prevTotal)} → ${formatGBP(total)})`,
      snippet: `Revised quote v${version} on ${jobId}`,
    });
  }
  return ok(s);
};

export const customerAcceptQuote = (state, actor, jobId) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'customer') return fail(state, 'You do not have access to this job.');
  if (job.proposal?.status !== 'SENT') return fail(state, 'There is no open proposal to accept.');
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      {
        ...j,
        stage: 'SCHEDULED',
        proposal: { ...j.proposal, status: 'LOCKED', counter: null },
        quoteHistory: [...j.quoteHistory, { version: j.proposal.version, by: 'customer', type: 'accepted', total: j.proposal.total, at: nowIso() }],
      },
      {
        msg: message('system', 'Local Workman', `${actor.name} accepted proposal v${job.proposal.version} — ${formatGBP(job.proposal.total)} locked. Job scheduled for ${job.proposal.arrival}.`, 'system'),
        timeline: 'Proposal locked — scheduled',
      }
    )
  );
  s = notify(s, traderRecipients(s, job), `${actor.name} accepted your ${formatGBP(job.proposal.total)} quote — job scheduled`, `/trader/jobs/${jobId}`);
  return ok(s);
};

export const customerCounterOffer = (state, actor, jobId, { amount, note }) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'customer') return fail(state, 'You do not have access to this job.');
  if (job.proposal?.status !== 'SENT') return fail(state, 'You can only counter an open proposal.');
  const amt = Math.round(Number(amount) * 100) / 100;
  if (!amt || amt <= 0) return fail(state, 'Enter a valid counter-offer amount.');
  if (amt >= job.proposal.total) return fail(state, 'A counter-offer should be lower than the current quote.');
  if (note?.trim()) {
    const blocked = moderateOrFlag(state, actor, note, { jobId, context: 'chat' });
    if (blocked) return blocked;
  }
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      {
        ...j,
        proposal: { ...j.proposal, status: 'COUNTERED', counter: { amount: amt, note: note?.trim() || '', at: nowIso() } },
        quoteHistory: [...j.quoteHistory, { version: j.proposal.version, by: 'customer', type: 'counter', total: amt, note: note?.trim() || '', at: nowIso() }],
      },
      {
        msg: message('customer', actor.name, `Counter-offer: ${formatGBP(amt)}${note?.trim() ? ` — “${note.trim()}”` : ''}`, 'counter'),
        timeline: `Customer countered — ${formatGBP(amt)}`,
      }
    )
  );
  s = notify(s, traderRecipients(s, job), `${actor.name} countered your quote with ${formatGBP(amt)}`, `/trader/jobs/${jobId}`);
  return ok(s);
};

export const customerDeclineQuote = (state, actor, jobId) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'customer') return fail(state, 'You do not have access to this job.');
  if (job.proposal?.status !== 'SENT') return fail(state, 'There is no open proposal to decline.');
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      {
        ...j,
        proposal: { ...j.proposal, status: 'DECLINED' },
        quoteHistory: [...j.quoteHistory, { version: j.proposal.version, by: 'customer', type: 'declined', total: j.proposal.total, at: nowIso() }],
      },
      {
        msg: message('system', 'Local Workman', `${actor.name} declined proposal v${job.proposal.version}. ${job.traderName} can send a revised quote.`, 'system'),
        timeline: `Quote v${job.proposal.version} declined`,
      }
    )
  );
  s = notify(s, traderRecipients(s, job), `${actor.name} declined your quote on ${jobId}`, `/trader/jobs/${jobId}`);
  return ok(s);
};

export const traderRespondToCounter = (state, actor, jobId, accept) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'trader') return fail(state, 'You do not have access to this job.');
  if (job.proposal?.status !== 'COUNTERED') return fail(state, 'There is no counter-offer to respond to.');
  const counter = job.proposal.counter;
  let s;
  if (accept) {
    s = patchJob(state, jobId, (j) => {
      const diff = j.proposal.total - counter.amount;
      return withEvent(
        {
          ...j,
          stage: 'SCHEDULED',
          proposal: {
            ...j.proposal,
            base: Math.max(0, Math.round((j.proposal.base - diff) * 100) / 100),
            total: counter.amount,
            status: 'LOCKED',
            counter: null,
          },
          quoteHistory: [...j.quoteHistory, { version: j.proposal.version, by: 'trader', type: 'counter-accepted', total: counter.amount, at: nowIso() }],
        },
        {
          msg: message('system', 'Local Workman', `${j.traderName} accepted the counter-offer — ${formatGBP(counter.amount)} locked. Job scheduled for ${j.proposal.arrival}.`, 'system'),
          timeline: 'Counter accepted — scheduled',
        }
      );
    });
    s = notify(s, job.customerId, `${job.traderName} accepted your ${formatGBP(counter.amount)} counter-offer — job scheduled`, `/customer/jobs/${jobId}`);
  } else {
    s = patchJob(state, jobId, (j) =>
      withEvent(
        {
          ...j,
          proposal: { ...j.proposal, status: 'SENT', counter: null },
          quoteHistory: [...j.quoteHistory, { version: j.proposal.version, by: 'trader', type: 'counter-declined', total: counter.amount, at: nowIso() }],
        },
        {
          msg: message('system', 'Local Workman', `${j.traderName} declined the ${formatGBP(counter.amount)} counter-offer. Original proposal of ${formatGBP(j.proposal.total)} still stands.`, 'system'),
          timeline: 'Counter declined',
        }
      )
    );
    s = notify(s, job.customerId, `${job.traderName} declined your counter-offer — original quote stands`, `/customer/jobs/${jobId}`);
  }
  return ok(s);
};

export const traderDeclineLead = (state, actor, jobId, reason) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'trader') return fail(state, 'You do not have access to this job.');
  if (!QUOTABLE_STAGES.includes(job.stage)) return fail(state, 'Only open leads can be declined.');
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      { ...j, stage: 'DECLINED' },
      {
        msg: message('system', 'Local Workman', `${j.traderName} is unable to take this job${reason ? `: ${reason}` : '.'}`, 'system'),
        timeline: 'Lead declined by trader',
      }
    )
  );
  s = notify(s, job.customerId, `${job.traderName} can’t take ${jobId} — browse other trades`, `/customer/jobs/${jobId}`);
  return ok(s);
};

export const customerCancelJob = (state, actor, jobId, reason) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'customer') return fail(state, 'You do not have access to this job.');
  if (['WORK COMPLETED', ...CLOSED_STAGES].includes(job.stage)) return fail(state, 'This job can no longer be cancelled.');
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      { ...j, stage: 'CANCELLED' },
      {
        msg: message('system', 'Local Workman', `${actor.name} cancelled this job${reason ? `: ${reason}` : '.'}`, 'system'),
        timeline: 'Job cancelled by customer',
      }
    )
  );
  s = notify(s, traderRecipients(s, job), `${actor.name} cancelled ${jobId}`, `/trader/jobs/${jobId}`);
  return ok(s);
};

export const traderCompleteAndInvoice = (state, actor, jobId, { completionNote } = {}) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'trader') return fail(state, 'You do not have access to this job.');
  if (job.stage !== 'SCHEDULED' || job.proposal?.status !== 'LOCKED') return fail(state, 'Only scheduled jobs with a locked proposal can be invoiced.');
  const [n, s0] = bump(state, 'invoice');
  const number = `INV-${n}`;
  const amount = job.proposal.total;
  let s = patchJob(s0, jobId, (j) => {
    let jj = { ...j, stage: 'WORK COMPLETED', invoice: { number, amount, issuedAt: nowIso(), dueAt: isoAhead({ days: 14 }), status: 'DUE' } };
    if (completionNote?.trim()) jj = withEvent(jj, { msg: message('trader', j.traderName, completionNote.trim()) });
    return withEvent(jj, {
      msg: message('system', 'Local Workman', `Work marked complete. Klarna invoice ${number} issued for ${formatGBP(amount)} — matching the locked quote.`, 'system'),
      timeline: `Work completed — invoice ${number} issued`,
    });
  });
  s = notify(s, job.customerId, `${job.traderName} completed the job — invoice ${number} for ${formatGBP(amount)} is ready to pay with Klarna`, `/customer/jobs/${jobId}`);
  return ok(s, { number });
};

export const customerPayInvoice = (state, actor, jobId, option) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'customer') return fail(state, 'You do not have access to this job.');
  if (job.stage !== 'WORK COMPLETED' || job.invoice?.status !== 'DUE') return fail(state, 'There is no invoice due on this job.');
  const ref = `KLR-UK-${Math.floor(10000 + Math.random() * 89999)}`;
  const labels = { paynow: 'Pay Now', pay30: 'Pay in 30 Days', split3: 'Pay in 3' };
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      {
        ...j,
        stage: 'PAID & CLOSED',
        invoice: { ...j.invoice, status: 'PAID' },
        klarna: { option, status: 'PAID', ref, paidAt: nowIso(), payoutStatus: 'processing' },
      },
      {
        msg: message('system', 'Klarna UK', `Invoice ${j.invoice.number} settled via Klarna (${labels[option] || option}). Ref ${ref}. Trader payout is processing.`, 'system'),
        timeline: `Paid via Klarna — ${ref}`,
      }
    )
  );
  s = notify(s, traderRecipients(s, job), `${actor.name} paid ${job.invoice.number} (${formatGBP(job.invoice.amount)}) via Klarna — payout processing`, `/trader/jobs/${jobId}`);
  return ok(s, { ref });
};

// ---------- reviews: AI interception and three-party mediation (spec 4.7B) ----------

const COMPLAINT_RE = /\b(refund\w*|scam\w*|rip ?off|never again|terrible|awful|dangerous|unsafe|complain\w*|dispute\w*|damag\w*|unfinished|overcharg\w*|cowboy\w*|ignored|no.?show)\b/i;

/** AI sentiment triage: why a review should be held for mediation, or null to publish */
export const reviewHoldReason = (rating, text) => {
  if (rating <= 3) return `${rating}★ rating is at or below the 3★ mediation threshold`;
  const hit = String(text || '').match(COMPLAINT_RE);
  return hit ? `Complaint language detected (“${hit[0]}”) despite a ${rating}★ rating` : null;
};

/** Publish a review: it goes public and counts towards the trader rating */
export const publishReview = (state, jobId, patch = {}) => {
  const job = findJob(state, jobId);
  if (!job?.review) return state;
  const r = patch.rating ?? job.review.rating;
  let s = patchJob(state, jobId, (j) =>
    withEvent({ ...j, review: { ...j.review, ...patch, status: 'published', publishedAt: nowIso() } }, { timeline: `Verified ${r}★ review published` })
  );
  return {
    ...s,
    traders: s.traders.map((t) => {
      if (t.id !== job.traderId) return t;
      const count = (t.reviews || 0) + 1;
      const rating2 = Math.round((((t.rating || 0) * (t.reviews || 0) + r) / count) * 100) / 100;
      return { ...t, reviews: count, rating: rating2 };
    }),
  };
};

/** Reviews that are visible to the public: legacy reviews have no status and count as published */
export const isReviewPublic = (review) => !!review && (!review.status || review.status === 'published');

export const submitReview = (state, actor, jobId, { rating, text, photos = [] }) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'customer') return fail(state, 'You do not have access to this job.');
  if (job.klarna?.status !== 'PAID') return fail(state, 'Reviews unlock once the Klarna invoice has been paid.');
  if (job.review) return fail(state, 'You have already reviewed this job.');
  const r = Math.min(5, Math.max(1, Number(rating) || 5));
  if (!String(text || '').trim()) return fail(state, 'Please write a few words about the job.');
  const blocked = moderateOrFlag(state, actor, text, { jobId, context: 'review' });
  if (blocked) return blocked;
  // Linked to both the company and the technician who did the work (spec 4.4.3)
  const technician = job.assignedTo ? findUser(state, job.assignedTo)?.name || null : null;
  const review = { rating: r, text: text.trim(), photos: photos.slice(0, 6), at: nowIso(), technician, status: 'published' };
  const hold = reviewHoldReason(r, text);
  if (!hold) {
    let s = patchJob(state, jobId, (j) => ({ ...j, review: { ...review, status: 'submitted' } }));
    s = publishReview(s, jobId);
    s = notify(s, traderRecipients(s, job), `${actor.name} left a verified ${r}★ review`, '/trader/reviews', 'reviews');
    return ok(s, { status: 'published' });
  }
  const [n, s0] = bump(state, 'rdisp');
  const id = `RVM-${n}`;
  let s = patchJob(s0, jobId, (j) =>
    withEvent({ ...j, review: { ...review, status: 'PENDING_MEDIATION', disputeId: id } }, { timeline: `Review held for mediation (${id})` })
  );
  const dispute = {
    id,
    reviewId: jobId,
    jobId,
    customerId: job.customerId,
    providerId: job.traderId,
    mediatorId: null,
    aiFlagReason: hold,
    // Kept for the record: a revised review overwrites job.review
    originalReview: { rating: r, text: text.trim(), at: review.at },
    status: 'open',
    openedAt: nowIso(),
    mediationTranscript: [
      { id: `mm-${rand()}`, party: 'system', author: 'AI Moderator', at: nowIso(), text: `Review held before publication: ${hold}. A platform mediator will join this room. Evidence: chat history, the locked quote and the job timeline.` },
    ],
    finalVerdict: null,
    verdictNote: '',
  };
  s = { ...s, reviewDisputes: [dispute, ...(s.reviewDisputes || [])] };
  s = notify(s, job.customerId, `Thanks for your review. It is held in mediation room ${id} before publishing.`, `/customer/mediation/${id}`, 'reviews');
  s = notify(s, traderRecipients(s, job), `A ${r}★ review on ${jobId} was held for mediation — join room ${id}`, `/trader/mediation/${id}`, 'reviews');
  s = notify(s, adminIds(s), `Mediation room ${id} opened: ${hold}`, `/admin/mediation/${id}`, 'reviews');
  return ok(s, { status: 'PENDING_MEDIATION', id });
};

export const traderReplyToReview = (state, actor, jobId, text) => {
  const job = findJob(state, jobId);
  if (actorParty(state, job, actor) !== 'trader') return fail(state, 'You do not have access to this job.');
  if (!isReviewPublic(job.review)) return fail(state, 'You can reply once the review is published.');
  const blocked = moderateOrFlag(state, actor, text, { jobId, context: 'review reply' });
  if (blocked) return blocked;
  return ok({
    ...state,
    traders: state.traders.map((t) =>
      t.id === job.traderId ? { ...t, reviewReplies: { ...(t.reviewReplies || {}), [jobId]: { text: text.trim(), at: nowIso() } } } : t
    ),
  });
};

export const raiseDispute = (state, actor, jobId, reason) => {
  const job = findJob(state, jobId);
  const party = actorParty(state, job, actor);
  if (!party || party === 'admin') return fail(state, 'You do not have access to this job.');
  if (job.dispute?.status === 'open') return fail(state, 'A dispute is already open on this job.');
  if (!['SCHEDULED', 'WORK COMPLETED', 'PAID & CLOSED'].includes(job.stage)) return fail(state, 'Disputes can be raised once a job is booked.');
  if (String(reason || '').trim().length < 10) return fail(state, 'Please describe the problem (at least 10 characters).');
  const [n, s0] = bump(state, 'dispute');
  const id = `DSP-${n}`;
  let s = patchJob(s0, jobId, (j) =>
    withEvent(
      { ...j, dispute: { id, raisedBy: party, raisedById: actor.id, reason: reason.trim(), status: 'open', resolution: '', at: nowIso() } },
      {
        msg: message('system', 'Local Workman', `${party === 'trader' ? j.traderName : actor.name} opened dispute ${id}. Our team will review within 48 hours.`, 'system'),
        timeline: `Dispute ${id} opened by ${party}`,
      }
    )
  );
  const other = party === 'customer' ? traderRecipients(s, job) : job.customerId;
  s = notify(s, other, `A dispute (${id}) was opened on ${jobId}`, `/${party === 'customer' ? 'trader' : 'customer'}/jobs/${jobId}`);
  s = notify(s, adminIds(s), `Dispute ${id} opened on ${jobId}`, `/admin/jobs/${jobId}`);
  // Frequent dispute initiators get flagged automatically
  const count = s.jobs.filter((j) => j.dispute?.raisedById === actor.id).length;
  if (count >= 3) {
    s = addFlag(s, { jobId, userId: actor.id, user: actor.name, role: actor.role, context: 'behaviour', category: 'Fraud / Anomaly', trigger: `${count} disputes raised`, snippet: reason.slice(0, 120) });
  }
  return ok(s, { id });
};

export const markNotificationsRead = (state, actor, ids = null) =>
  ok({
    ...state,
    notifications: state.notifications.map((n) =>
      n.userId === actor.id && (!ids || ids.includes(n.id)) ? { ...n, read: true } : n
    ),
  });

// ---------- trader account ----------

export const updateStorefront = (state, actor, fields) => {
  if (!hasTraderPermission(actor, 'storefront')) return fail(state, 'You do not have permission to edit the storefront.');
  const trader = findTrader(state, actor.traderId);
  if (!trader) return fail(state, 'Trader profile not found.');
  const blocked = moderateOrFlag(state, actor, `${fields.name || ''} ${fields.bio || ''}`, { context: 'profile' });
  if (blocked) return blocked;
  const cats = state.categories.filter((c) => (fields.categoryIds || []).includes(c.id));
  const s = {
    ...state,
    traders: state.traders.map((t) =>
      t.id === trader.id
        ? {
            ...t,
            ...fields,
            name: fields.name?.trim() || t.name,
            radius: Math.min(50, Math.max(1, Number(fields.radius) || t.radius)),
            category: cats[0]?.name || t.category,
          }
        : t
    ),
  };
  return ok(s);
};

export const uploadTraderDocument = (state, actor, { name, type }) => {
  if (!hasTraderPermission(actor, 'storefront')) return fail(state, 'You do not have permission to upload credentials.');
  const trader = findTrader(state, actor.traderId);
  if (!trader) return fail(state, 'Trader profile not found.');
  const doc = { id: `d-${rand()}`, name, type, status: 'pending', uploaded: nowIso() };
  let s = {
    ...state,
    traders: state.traders.map((t) =>
      t.id === trader.id ? { ...t, documents: [...t.documents, doc], kyc: t.kyc === 'verified' ? 'verified' : 'pending' } : t
    ),
  };
  s = notify(s, adminIds(s), `${trader.name} uploaded “${name}” for review`, `/admin/traders/${trader.id}`);
  return ok(s);
};

const patchSub = (state, traderId, fn) => ({
  ...state,
  traders: state.traders.map((t) => (t.id === traderId ? { ...t, subscription: fn(t.subscription || {}) } : t)),
});

export const startSubscription = (state, actor, cardInfo) => {
  if (!hasTraderPermission(actor, 'billing')) return fail(state, 'You do not have permission to manage billing.');
  const trader = findTrader(state, actor.traderId);
  if (!trader) return fail(state, 'Trader profile not found.');
  const digits = String(cardInfo.number || '').replace(/\s/g, '');
  if (!/^\d{16}$/.test(digits)) return fail(state, 'Enter a 16-digit card number (test: 4242 4242 4242 4242).');
  if (digits === '4000000000000002') return fail(state, 'Your card was declined (Stripe test card). Try 4242 4242 4242 4242.');
  if (!/^\d{2}\/\d{2}$/.test(cardInfo.exp || '')) return fail(state, 'Expiry must be MM/YY.');
  if (!/^\d{3,4}$/.test(cardInfo.cvc || '')) return fail(state, 'Enter the 3-digit CVC.');
  const interval = cardInfo.interval === 'year' ? 'year' : 'month';
  const price = planCharge(state, trader, interval);
  const inv = { id: `in_${rand()}`, date: nowIso(), amount: price, vat: vatOf(price), status: 'paid', description: interval === 'year' ? `Annual plan (${annualDiscountPct(state)}% off)` : undefined };
  let s = patchSub(state, trader.id, (sub) => ({
    ...sub,
    status: 'active',
    interval,
    pendingInterval: null,
    startedOn: sub.startedOn || nowIso(),
    renewsOn: isoAhead({ days: periodDays(interval) }),
    pastDueSince: null,
    cancelAtPeriodEnd: false,
    card: { brand: digits.startsWith('5') ? 'Mastercard' : 'Visa', last4: digits.slice(-4), exp: cardInfo.exp },
    invoices: [inv, ...(sub.invoices || [])],
  }));
  s = notify(s, actor.id, `Subscription active — ${formatGBP(price)} paid${interval === 'year' ? ' for the year' : ''}. Your storefront goes live in search once verified.`, '/trader/billing');
  return ok(s);
};

export const updateCard = (state, actor, cardInfo) => {
  if (!hasTraderPermission(actor, 'billing')) return fail(state, 'You do not have permission to update the payment card.');
  const digits = String(cardInfo.number || '').replace(/\s/g, '');
  if (!/^\d{16}$/.test(digits)) return fail(state, 'Enter a 16-digit card number.');
  if (!/^\d{2}\/\d{2}$/.test(cardInfo.exp || '')) return fail(state, 'Expiry must be MM/YY.');
  return ok(patchSub(state, actor.traderId, (sub) => ({ ...sub, card: { brand: digits.startsWith('5') ? 'Mastercard' : 'Visa', last4: digits.slice(-4), exp: cardInfo.exp } })));
};

export const setCancelAtPeriodEnd = (state, actor, cancel) => {
  if (!hasTraderPermission(actor, 'billing')) return fail(state, 'You do not have permission to change subscription status.');
  return ok(patchSub(state, actor.traderId, (sub) => ({ ...sub, cancelAtPeriodEnd: cancel })));
};

export const retrySubscriptionPayment = (state, actor) => {
  if (!hasTraderPermission(actor, 'billing')) return fail(state, 'You do not have permission to manage billing.');
  const trader = findTrader(state, actor.traderId);
  const price = planCharge(state, findTrader(state, actor.traderId));
  let s = patchSub(state, trader.id, (sub) => ({
    ...sub,
    status: 'active',
    pastDueSince: null,
    renewsOn: isoAhead({ days: periodDays(sub.interval) }),
    invoices: [
      { id: `in_${rand()}`, date: nowIso(), amount: price, vat: Math.round((price / 6) * 100) / 100, status: 'paid' },
      ...(sub.invoices || []).map((i) => (i.status === 'failed' ? { ...i, status: 'void' } : i)),
    ],
  }));
  s = notify(s, actor.id, 'Payment succeeded — subscription active again.', '/trader/billing');
  return ok(s);
};

/**
 * Switch between monthly and annual billing (Stripe subscription schedule).
 * Monthly → annual starts now: the unused part of the month is credited against the
 * annual charge. Annual → monthly takes effect when the paid year ends.
 */
export const setBillingInterval = (state, actor, interval) => {
  if (!hasTraderPermission(actor, 'billing')) return fail(state, 'You do not have permission to manage billing.');
  const trader = findTrader(state, actor.traderId);
  const sub = trader?.subscription;
  if (!sub || !['active', 'past_due'].includes(sub.status)) return fail(state, 'Start a subscription first.');
  if (!['month', 'year'].includes(interval)) return fail(state, 'Choose monthly or annual billing.');
  const current = intervalOf(trader);
  if (interval === current && !sub.pendingInterval) return fail(state, `You are already billed ${interval === 'year' ? 'annually' : 'monthly'}.`);
  if (interval === current) return ok(patchSub(state, trader.id, (x) => ({ ...x, pendingInterval: null })));
  if (interval === 'month') {
    const s = patchSub(state, trader.id, (x) => ({ ...x, pendingInterval: 'month' }));
    return ok(notify(s, actor.id, `Monthly billing starts when your annual plan ends on ${new Date(sub.renewsOn).toLocaleDateString('en-GB')}.`, '/trader/billing', 'payments'), { effective: sub.renewsOn, charged: 0 });
  }
  const daysLeft = Math.max(0, Math.min(30, Math.ceil((new Date(sub.renewsOn) - Date.now()) / 86400000)));
  const credit = Math.round(((planPrice(state, trader) * daysLeft) / 30) * 100) / 100;
  const charge = Math.max(0, Math.round((planCharge(state, trader, 'year') - credit) * 100) / 100);
  const inv = { id: `in_${rand()}`, date: nowIso(), amount: charge, vat: vatOf(charge), status: 'paid', description: `Switch to annual plan (${formatGBP(credit)} unused monthly credit applied)` };
  let s = patchSub(state, trader.id, (x) => ({ ...x, interval: 'year', pendingInterval: null, renewsOn: isoAhead({ days: 365 }), invoices: [inv, ...(x.invoices || [])] }));
  s = notify(s, actor.id, `Switched to annual billing — ${formatGBP(charge)} charged after a ${formatGBP(credit)} credit. Renews in 12 months.`, '/trader/billing', 'payments');
  return ok(s, { charged: charge, credit });
};

// Demo helper: simulate the Stripe `invoice.payment_failed` webhook
export const simulateFailedRenewal = (state, actor) => {
  if (!hasTraderPermission(actor, 'billing')) return fail(state, 'You do not have permission to manage billing.');
  const price = planCharge(state, findTrader(state, actor.traderId));
  let s = patchSub(state, actor.traderId, (sub) => ({
    ...sub,
    status: 'past_due',
    pastDueSince: nowIso(),
    invoices: [{ id: `in_${rand()}`, date: nowIso(), amount: price, vat: Math.round((price / 6) * 100) / 100, status: 'failed' }, ...(sub.invoices || [])],
  }));
  s = notify(s, actor.id, `Renewal payment failed — ${state.settings.graceDays}-day grace period started. Update your card to stay visible.`, '/trader/billing');
  return ok(s);
};

// ---------- messaging: read receipts, reports, site-visit slots ----------

/** Unread messages in a job for one party (anything from the other side after their last read) */
export const unreadCountFor = (job, party) => {
  const since = job?.reads?.[party] ? new Date(job.reads[party]).getTime() : 0;
  return (job?.messages || []).filter((m) => m.sender !== party && new Date(m.at).getTime() > since).length;
};

export const partyFor = (state, job, user) => actorParty(state, job, user);

export const markJobRead = (state, actor, jobId) => {
  const job = findJob(state, jobId);
  const party = actorParty(state, job, actor);
  if (!job || !party || party === 'admin') return ok(state);
  if (unreadCountFor(job, party) === 0 && job.reads?.[party]) return ok(state);
  // Not patchJob: reading must not move the conversation up the inbox
  return ok({ ...state, jobs: state.jobs.map((j) => (j.id === jobId ? { ...j, reads: { ...(j.reads || {}), [party]: nowIso() } } : j)) });
};

export const reportMessage = (state, actor, jobId, messageId, reason) => {
  const job = findJob(state, jobId);
  const party = actorParty(state, job, actor);
  if (!job || !party) return fail(state, 'You do not have access to this job.');
  const msg = job.messages.find((m) => m.id === messageId);
  if (!msg) return fail(state, 'Message not found.');
  if (msg.sender === party) return fail(state, 'You cannot report your own message.');
  if ((job.reports || []).some((r) => r.messageId === messageId && r.by === actor.id)) return fail(state, 'You already reported this message.');
  let s = patchJob(state, jobId, (j) => ({ ...j, reports: [...(j.reports || []), { messageId, by: actor.id, reason, at: nowIso() }] }));
  const offender = msg.authorId ? findUser(s, msg.authorId) : msg.sender === 'customer' ? findUser(s, job.customerId) : findUser(s, findTrader(s, job.traderId)?.ownerId);
  s = addFlag(s, {
    jobId,
    userId: offender?.id || null,
    user: msg.author,
    role: msg.sender,
    context: 'reported message',
    category: 'User report',
    trigger: `Reported by ${actor.name}: ${reason}`,
    snippet: String(msg.text).slice(0, 120),
  });
  return ok(s);
};

/** Either side offers up to 3 times for a site visit or survey before a fixed quote */
export const proposeVisitTimes = (state, actor, jobId, { slots, note }) => {
  const job = findJob(state, jobId);
  const party = actorParty(state, job, actor);
  if (!job || !party || party === 'admin') return fail(state, 'You do not have access to this job.');
  if (!QUOTABLE_STAGES.includes(job.stage)) return fail(state, 'Visit times can be arranged before the booking is locked.');
  const clean = (slots || []).filter(Boolean).filter((x) => new Date(x).getTime() > Date.now());
  if (!clean.length) return fail(state, 'Add at least one future date and time.');
  if (note?.trim()) {
    const blocked = moderateOrFlag(state, actor, note, { jobId, context: 'chat' });
    if (blocked) return blocked;
  }
  const author = party === 'trader' ? job.traderName : actor.name;
  let s = patchJob(state, jobId, (j) => ({
    ...withEvent(j, {
      msg: message(party, author, note?.trim() || '', 'times', { authorId: actor.id, slots: clean.slice(0, 3), status: 'open' }),
      timeline: `${party === 'trader' ? 'Trader' : 'Customer'} proposed visit times`,
    }),
    reads: { ...(j.reads || {}), [party]: nowIso() },
  }));
  const other = party === 'customer' ? traderRecipients(s, job) : job.customerId;
  s = notify(s, other, `${author} suggested ${clean.length} visit time${clean.length === 1 ? '' : 's'} for ${job.title}`, `/${party === 'customer' ? 'trader' : 'customer'}/messages/${jobId}`);
  return ok(s);
};

export const acceptVisitTime = (state, actor, jobId, messageId, slot) => {
  const job = findJob(state, jobId);
  const party = actorParty(state, job, actor);
  if (!job || !party || party === 'admin') return fail(state, 'You do not have access to this job.');
  const msg = job.messages.find((m) => m.id === messageId && m.kind === 'times');
  if (!msg || msg.status !== 'open') return fail(state, 'These times are no longer available.');
  if (msg.sender === party) return fail(state, 'The other side needs to pick one of your times.');
  if (!msg.slots.includes(slot)) return fail(state, 'Pick one of the suggested times.');
  const when = new Date(slot).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  let s = patchJob(state, jobId, (j) => ({
    ...withEvent(
      {
        ...j,
        siteVisit: { at: slot, agreedAt: nowIso() },
        messages: j.messages.map((m) => (m.id === messageId ? { ...m, status: 'accepted', chosen: slot } : m.kind === 'times' && m.status === 'open' ? { ...m, status: 'superseded' } : m)),
      },
      { msg: message('system', 'Local Workman', `Site visit agreed for ${when}. Both sides have it in their schedule.`, 'system'), timeline: `Site visit agreed for ${when}` }
    ),
    reads: { ...(j.reads || {}), [party]: nowIso() },
  }));
  const other = party === 'customer' ? traderRecipients(s, job) : job.customerId;
  s = notify(s, other, `Site visit confirmed for ${when} (${job.title})`, `/${party === 'customer' ? 'trader' : 'customer'}/messages/${jobId}`);
  return ok(s);
};

// ---------- company teams ----------

export const inviteTeamMember = (state, actor, { name, email, teamRole }) => {
  if (!hasTraderPermission(actor, 'team')) return fail(state, 'You do not have permission to invite team members.');
  const trader = findTrader(state, actor.traderId);
  if (trader?.accountType !== 'company') return fail(state, 'Team members are available on limited company accounts.');
  if (teamRole === 'admin' && teamRoleOf(actor) !== 'owner') return fail(state, 'Only the account owner can invite a company admin.');
  const mail = String(email || '').trim().toLowerCase();
  if (!String(name || '').trim()) return fail(state, 'Enter the person’s name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return fail(state, 'Enter a valid email address.');
  if (!['admin', 'engineer'].includes(teamRole)) return fail(state, 'Choose Admin or Engineer.');
  if (state.users.some((u) => u.email.toLowerCase() === mail)) return fail(state, 'Someone already uses this email on Local Workman.');
  if ((trader.invites || []).some((i) => i.email === mail && i.status === 'pending')) return fail(state, 'An invite is already waiting for this email.');
  const invite = { id: `inv-${rand()}`, name: name.trim(), email: mail, teamRole, status: 'pending', invitedBy: actor.name, at: nowIso() };
  const s = { ...state, traders: state.traders.map((t) => (t.id === trader.id ? { ...t, invites: [invite, ...(t.invites || [])] } : t)) };
  return ok(s, invite);
};

export const revokeInvite = (state, actor, inviteId) => {
  if (!hasTraderPermission(actor, 'team')) return fail(state, 'You do not have permission to revoke invites.');
  return ok({
    ...state,
    traders: state.traders.map((t) =>
      t.id === actor.traderId ? { ...t, invites: (t.invites || []).map((i) => (i.id === inviteId ? { ...i, status: 'revoked' } : i)) } : t
    ),
  });
};

export const findInvite = (state, inviteId) => {
  for (const t of state.traders) {
    const inv = (t.invites || []).find((i) => i.id === inviteId);
    if (inv) return { trader: t, invite: inv };
  }
  return null;
};

/** Public: the invited person sets a password and joins the company (no actor) */
export const acceptInvite = (state, { inviteId, name, phone, password }) => {
  const found = findInvite(state, inviteId);
  if (!found || found.invite.status !== 'pending') return fail(state, 'This invite has expired or was already used. Ask your company admin for a new one.');
  if (String(password || '').length < 8) return fail(state, 'Password must be at least 8 characters.');
  const { trader, invite } = found;
  const user = {
    id: `u-${rand()}`,
    role: 'trader',
    traderId: trader.id,
    teamRole: invite.teamRole,
    name: name?.trim() || invite.name,
    email: invite.email,
    password,
    phone: phone?.trim() || '',
    status: 'active',
    joined: nowIso(),
    warnings: 0,
    notifyPrefs: { email: true, sms: true, push: true },
  };
  let s = {
    ...state,
    users: [...state.users, user],
    traders: state.traders.map((t) =>
      t.id === trader.id ? { ...t, invites: t.invites.map((i) => (i.id === inviteId ? { ...i, status: 'accepted', userId: user.id } : i)) } : t
    ),
  };
  s = notify(s, traderRecipients(s, { traderId: trader.id }).filter((id) => id !== user.id), `${user.name} joined ${trader.name} as ${TEAM_ROLES[invite.teamRole]}`, '/trader/team');
  return ok(s, user);
};

export const setTeamRole = (state, actor, userId, teamRole) => {
  if (!hasTraderPermission(actor, 'team')) return fail(state, 'You do not have permission to change team roles.');
  const member = findUser(state, userId);
  if (!member || member.traderId !== actor.traderId || member.status === 'removed') return fail(state, 'Team member not found.');
  if (teamRoleOf(member) === 'owner') return fail(state, 'The owner’s role cannot be changed.');
  if (!['admin', 'engineer'].includes(teamRole)) return fail(state, 'Choose Admin or Engineer.');
  if ((teamRole === 'admin' || teamRoleOf(member) === 'admin') && teamRoleOf(actor) !== 'owner') {
    return fail(state, 'Only the account owner can promote or demote company admins.');
  }
  const s = {
    ...state,
    users: state.users.map((u) => (u.id === userId ? { ...u, teamRole, permissions: undefined } : u)),
  };
  return ok(notify(s, userId, `Your role at ${findTrader(s, actor.traderId)?.name} is now ${TEAM_ROLES[teamRole]}`, '/trader'));
};

export const setMemberPermissions = (state, actor, userId, permissions) => {
  if (!hasTraderPermission(actor, 'team')) return fail(state, 'You do not have permission to change member access.');
  const member = findUser(state, userId);
  if (!member || member.traderId !== actor.traderId || member.status === 'removed') return fail(state, 'Team member not found.');
  if (teamRoleOf(member) === 'owner') return fail(state, 'The owner always has full access.');
  if (teamRoleOf(member) === 'admin' && teamRoleOf(actor) !== 'owner') {
    return fail(state, 'Only the account owner can change another admin’s access.');
  }
  const nextPerms = Object.fromEntries(TRADER_PERMISSIONS.map((p) => [p.key, !!permissions?.[p.key]]));
  const s = { ...state, users: state.users.map((u) => (u.id === userId ? { ...u, permissions: nextPerms } : u)) };
  return ok(notify(s, userId, `Your workspace permissions at ${findTrader(s, actor.traderId)?.name} were updated`, '/trader'));
};

export const removeTeamMember = (state, actor, userId) => {
  if (!hasTraderPermission(actor, 'team')) return fail(state, 'You do not have permission to remove team members.');
  const member = findUser(state, userId);
  if (!member || member.traderId !== actor.traderId || member.status === 'removed') return fail(state, 'Team member not found.');
  if (teamRoleOf(member) === 'owner') return fail(state, 'The owner cannot be removed.');
  if (member.id === actor.id) return fail(state, 'You cannot remove yourself.');
  if (teamRoleOf(member) === 'admin' && teamRoleOf(actor) !== 'owner') {
    return fail(state, 'Only the account owner can remove a company admin.');
  }
  // Access ends at once; only open jobs return to Unassigned while closed jobs keep attribution
  return ok({
    ...state,
    users: state.users.map((u) => (u.id === userId ? { ...u, status: 'removed', traderId: null } : u)),
    jobs: state.jobs.map((j) => (j.assignedTo === userId && !CLOSED_STAGES.includes(j.stage) ? { ...j, assignedTo: null } : j)),
  });
};

export const assignJob = (state, actor, jobId, userId) => {
  if (!hasTraderPermission(actor, 'assign')) return fail(state, 'You do not have permission to assign jobs.');
  const job = findJob(state, jobId);
  if (!job || job.traderId !== actor.traderId) return fail(state, 'Job not found.');
  if (CLOSED_STAGES.includes(job.stage)) return fail(state, 'Completed or closed jobs cannot be reassigned.');
  const nextId = userId || null;
  if ((job.assignedTo || null) === nextId) return ok(state);
  const member = nextId ? findUser(state, nextId) : null;
  if (nextId && (!member || member.traderId !== actor.traderId || member.status !== 'active')) return fail(state, 'Choose an active person on your team.');
  const prevId = job.assignedTo;
  let s = patchJob(state, jobId, (j) => withEvent({ ...j, assignedTo: nextId }, { timeline: member ? `Assigned to ${member.name}` : 'Unassigned' }));
  if (member && member.id !== actor.id) s = notify(s, member.id, `${actor.name} assigned you ${jobId}: ${job.title}`, `/trader/jobs/${jobId}`);
  if (prevId && prevId !== nextId && prevId !== actor.id) {
    s = notify(s, prevId, member ? `${jobId} was reassigned to ${member.name}` : `${jobId} was moved to Unassigned`, '/trader/leads');
  }
  return ok(s);
};

// ---------- admin ----------
// The real API must enforce this server-side too; the check here keeps the
// mock honest and stops a non-admin session calling admin actions.
// Each admin action checks the staff role's module permission (constants/rbac.js).

export const adminSetUserStatus = (state, admin, userId, status) => {
  const denied = adminDenied(state, admin, findUser(state, userId)?.role === 'customer' ? 'customers' : 'traders', 'write');
  if (denied) return fail(state, denied);
  const user = findUser(state, userId);
  if (!user || user.role === 'admin') return fail(state, 'Cannot change this account.');
  let s = { ...state, users: state.users.map((u) => (u.id === userId ? { ...u, status } : u)) };
  // Only the owner's suspension hides the business; a team member just loses access
  if (user.traderId && findTrader(s, user.traderId)?.ownerId === user.id) s = { ...s, traders: s.traders.map((t) => (t.id === user.traderId ? { ...t, suspended: status === 'suspended' } : t)) };
  s = notify(s, userId, status === 'suspended' ? 'Your account has been suspended by Local Workman.' : 'Your account has been reinstated.', '/');
  return ok(audit(s, admin, status === 'suspended' ? 'Suspended user' : 'Reinstated user', user.name));
};

export const adminWarnUser = (state, admin, userId, reason) => {
  const denied = adminDenied(state, admin, findUser(state, userId)?.role === 'customer' ? 'customers' : 'traders', 'write');
  if (denied) return fail(state, denied);
  const user = findUser(state, userId);
  if (!user) return fail(state, 'User not found.');
  let s = { ...state, users: state.users.map((u) => (u.id === userId ? { ...u, warnings: (u.warnings || 0) + 1 } : u)) };
  s = notify(s, userId, `Account warning: ${reason || 'Community guidelines breach'}`, user.role === 'trader' ? '/trader' : '/customer');
  return ok(audit(s, admin, 'Warned user', `${user.name} — ${reason || ''}`));
};

export const adminSetKyc = (state, admin, traderId, kyc) => {
  const denied = adminDenied(state, admin, 'verification', 'approve');
  if (denied) return fail(state, denied);
  const trader = findTrader(state, traderId);
  if (!trader) return fail(state, 'Trader not found.');
  let s = {
    ...state,
    traders: state.traders.map((t) =>
      t.id === traderId
        ? {
            ...t,
            kyc,
            verified: kyc === 'verified',
            documents: kyc === 'verified' ? t.documents.map((d) => (d.status === 'pending' ? { ...d, status: 'approved' } : d)) : t.documents,
          }
        : t
    ),
  };
  s = notify(s, traderRecipients(s, { traderId: trader.id }), kyc === 'verified' ? 'Your trade credentials are verified — Verified badge is live.' : kyc === 'rejected' ? 'Verification rejected — please re-upload valid documents.' : 'Verification set back to pending.', '/trader/storefront');
  return ok(audit(s, admin, `KYC → ${kyc}`, trader.name));
};

export const adminReviewDocument = (state, admin, traderId, docId, status) => {
  const denied = adminDenied(state, admin, 'verification', 'approve');
  if (denied) return fail(state, denied);
  const trader = findTrader(state, traderId);
  const s = {
    ...state,
    traders: state.traders.map((t) =>
      t.id === traderId ? { ...t, documents: t.documents.map((d) => (d.id === docId ? { ...d, status } : d)) } : t
    ),
  };
  const doc = trader.documents.find((d) => d.id === docId);
  return ok(audit(notify(s, traderRecipients(s, { traderId: trader.id }), `Document “${doc?.name}” ${status}`, '/trader/storefront'), admin, `Document ${status}`, `${trader.name} — ${doc?.name}`));
};

export const adminSetSubscription = (state, admin, traderId, status) => {
  const denied = adminDenied(state, admin, 'finance', 'write');
  if (denied) return fail(state, denied);
  const trader = findTrader(state, traderId);
  let s = patchSub(state, traderId, (sub) => ({
    ...sub,
    status,
    pastDueSince: status === 'past_due' ? nowIso() : null,
    renewsOn: status === 'active' ? isoAhead({ days: 30 }) : sub.renewsOn,
    card: sub.card || { brand: 'Visa', last4: '0000', exp: '12/29' },
  }));
  s = notify(s, traderRecipients(s, { traderId: trader.id }), `Subscription status updated to ${status.replace('_', ' ')} by Local Workman.`, '/trader/billing');
  return ok(audit(s, admin, `Subscription → ${status}`, trader.name));
};

export const adminResolveFlag = (state, admin, flagId, action) => {
  const denied = adminDenied(state, admin, 'moderation', 'approve');
  if (denied) return fail(state, denied);
  const flag = state.moderationQueue.find((m) => m.id === flagId);
  if (!flag) return fail(state, 'Flag not found.');
  const statusMap = { resolve: 'Resolved', dismiss: 'Dismissed', warn: 'Warned', suspend: 'Suspended' };
  let s = { ...state, moderationQueue: state.moderationQueue.map((m) => (m.id === flagId ? { ...m, status: statusMap[action] || 'Resolved', resolvedBy: admin.name, resolvedAt: nowIso() } : m)) };
  if (action === 'warn' && flag.userId) s = adminWarnUser(s, admin, flag.userId, `${flag.category} (${flag.id})`).state;
  if (action === 'suspend' && flag.userId) s = adminSetUserStatus(s, admin, flag.userId, 'suspended').state;
  return ok(audit(s, admin, `Flag ${statusMap[action]}`, `${flag.id} — ${flag.user}`));
};

/**
 * refund: false | true (full) | number (partial, in pounds).
 * Full: Klarna returns everything and the trader payout is reversed.
 * Partial: the payment stays PAID, the refund is recorded and the payout drops by that amount.
 */
export const adminResolveDispute = (state, admin, jobId, { resolution, refund }) => {
  const denied = adminDenied(state, admin, 'disputes', 'approve');
  if (denied) return fail(state, denied);
  const job = findJob(state, jobId);
  if (job?.dispute?.status !== 'open') return fail(state, 'No open dispute on this job.');
  if (!String(resolution || '').trim()) return fail(state, 'Write a resolution note for both parties.');
  const total = job.invoice?.amount || job.proposal?.total || 0;
  let amount = 0;
  if (refund) {
    if (job.klarna?.status !== 'PAID') return fail(state, 'Refunds are only possible once the invoice has been paid.');
    amount = refund === true ? total : Math.round(Number(refund) * 100) / 100;
    if (!(amount > 0)) return fail(state, 'Enter a refund amount above £0.');
    if (amount > total) return fail(state, `A refund cannot be more than the ${formatGBP(total)} paid.`);
  }
  const full = amount > 0 && amount >= total;
  const partial = amount > 0 && !full;
  const refundText = full ? ' A full Klarna refund has been issued.' : partial ? ` A partial Klarna refund of ${formatGBP(amount)} has been issued.` : '';
  let s = patchJob(state, jobId, (j) =>
    withEvent(
      {
        ...j,
        dispute: { ...j.dispute, status: 'resolved', resolution: resolution.trim(), refund: amount > 0, refundAmount: amount, resolvedAt: nowIso() },
        klarna: full
          ? { ...j.klarna, status: 'REFUNDED', refundedAmount: amount, payoutStatus: 'reversed' }
          : partial
            ? { ...j.klarna, refundedAmount: amount, payoutAmount: Math.round((total - amount) * 100) / 100 }
            : j.klarna,
      },
      {
        msg: message('admin', 'Local Workman Support', `Dispute ${j.dispute.id} resolved: ${resolution.trim()}${refundText}`, 'system'),
        timeline: `Dispute ${j.dispute.id} resolved${full ? ' — refunded' : partial ? ` — ${formatGBP(amount)} refunded` : ''}`,
      }
    )
  );
  s = notify(s, job.customerId, `Dispute ${job.dispute.id} resolved${amount ? ` — ${formatGBP(amount)} refunded` : ''}`, `/customer/jobs/${jobId}`);
  s = notify(s, traderRecipients(s, job), `Dispute ${job.dispute.id} resolved${amount ? ` — ${formatGBP(amount)} refunded to the customer` : ''}`, `/trader/jobs/${jobId}`);
  return ok(audit(s, admin, full ? 'Resolved dispute with full refund' : partial ? `Resolved dispute with ${formatGBP(amount)} refund` : 'Resolved dispute', `${job.dispute.id} / ${jobId}`));
};

export const adminSetJobStage = (state, admin, jobId, stage) => {
  const denied = adminDenied(state, admin, 'jobs', 'write');
  if (denied) return fail(state, denied);
  const job = findJob(state, jobId);
  if (!job) return fail(state, 'Job not found.');
  if (![...JOB_STAGES, ...CLOSED_STAGES].includes(stage)) return fail(state, `“${stage}” is not a job stage.`);
  if (stage === job.stage) return fail(state, `The job is already ${stage}.`);
  const s = patchJob(state, jobId, (j) => withEvent({ ...j, stage }, { timeline: `Stage overridden to ${stage} by admin` }));
  return ok(audit(s, admin, `Job stage → ${stage}`, jobId));
};

export const adminMarkPayout = (state, admin, jobId) => {
  const denied = adminDenied(state, admin, 'finance', 'approve');
  if (denied) return fail(state, denied);
  const job = findJob(state, jobId);
  if (!job) return fail(state, 'Job not found.');
  if (job.klarna?.status === 'REFUNDED') return fail(state, 'This payment was refunded in full, so there is no payout.');
  if (job.klarna?.status !== 'PAID') return fail(state, 'The customer has not paid this invoice, so there is nothing to pay out.');
  if (job.klarna.payoutStatus !== 'processing') return fail(state, `Payout is already ${String(job.klarna.payoutStatus || 'settled').replace('_', ' ')}.`);
  if (job.dispute?.status === 'open') return fail(state, `Resolve dispute ${job.dispute.id} before releasing the payout.`);
  const s = patchJob(state, jobId, (j) => ({ ...j, klarna: { ...j.klarna, payoutStatus: 'paid_out', paidOutAt: nowIso() } }));
  return ok(audit(notify(s, traderRecipients(s, job), `Payout for ${job.invoice?.number} sent to your bank`, `/trader/jobs/${jobId}`), admin, 'Released payout', jobId));
};

export const adminAssignJob = (state, admin, jobId, userId) => {
  const denied = adminDenied(state, admin, 'jobs', 'write');
  if (denied) return fail(state, denied);
  const job = findJob(state, jobId);
  if (!job) return fail(state, 'Job not found.');
  const trader = findTrader(state, job.traderId);
  if (trader?.accountType !== 'company') return fail(state, 'Sole trader accounts only have the owner login.');
  if (CLOSED_STAGES.includes(job.stage)) return fail(state, 'Completed or closed jobs cannot be reassigned.');
  const nextId = userId || null;
  if ((job.assignedTo || null) === nextId) return ok(state);
  const member = nextId ? findUser(state, nextId) : null;
  if (nextId && (!member || member.traderId !== trader.id || member.status !== 'active')) return fail(state, 'Choose an active team member.');
  const prevId = job.assignedTo;
  let s = patchJob(state, jobId, (j) => withEvent({ ...j, assignedTo: nextId }, { timeline: member ? `Assigned to ${member.name} by support` : 'Unassigned by support' }));
  if (member) s = notify(s, member.id, `Support assigned you ${jobId}: ${job.title}`, `/trader/jobs/${jobId}`);
  if (prevId && prevId !== nextId) {
    s = notify(s, prevId, member ? `${jobId} was reassigned to ${member.name}` : `${jobId} was moved to Unassigned`, '/trader/leads');
  }
  return ok(audit(s, admin, member ? 'Assigned job' : 'Unassigned job', `${jobId} (${member ? member.name : trader.name})`));
};

export const adminSetTeamRole = (state, admin, traderId, userId, teamRole) => {
  const denied = adminDenied(state, admin, 'traders', 'write');
  if (denied) return fail(state, denied);
  const trader = findTrader(state, traderId);
  const member = findUser(state, userId);
  if (!trader || !member || member.traderId !== traderId) return fail(state, 'Team member not found.');
  if (teamRoleOf(member) === 'owner') return fail(state, 'The owner’s role cannot be changed.');
  if (!['admin', 'engineer'].includes(teamRole)) return fail(state, 'Choose Admin or Engineer.');
  let s = {
    ...state,
    users: state.users.map((u) => (u.id === userId ? { ...u, teamRole, permissions: undefined } : u)),
  };
  s = notify(s, userId, `Your role at ${trader.name} was set to ${TEAM_ROLES[teamRole]}`, '/trader');
  return ok(audit(s, admin, `Team role → ${TEAM_ROLES[teamRole]}`, `${member.name} (${trader.name})`));
};

export const adminSetMemberPermissions = (state, admin, traderId, userId, permissions) => {
  const denied = adminDenied(state, admin, 'traders', 'write');
  if (denied) return fail(state, denied);
  const trader = findTrader(state, traderId);
  const member = findUser(state, userId);
  if (!trader || !member || member.traderId !== traderId) return fail(state, 'Team member not found.');
  if (teamRoleOf(member) === 'owner') return fail(state, 'The owner always has full access.');
  const nextPerms = Object.fromEntries(TRADER_PERMISSIONS.map((p) => [p.key, !!permissions?.[p.key]]));
  let s = { ...state, users: state.users.map((u) => (u.id === userId ? { ...u, permissions: nextPerms } : u)) };
  s = notify(s, userId, `Your workspace permissions at ${trader.name} were updated`, '/trader');
  return ok(audit(s, admin, 'Updated team access', `${member.name} (${trader.name})`));
};

export const adminUpdateCollections = (state, admin, patch, action, target) => {
  const denied = adminDenied(state, admin, moduleForPatch(patch, action), 'write');
  return denied ? fail(state, denied) : ok(audit({ ...state, ...patch }, admin, action, target));
};
