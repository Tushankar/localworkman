// Omnichannel notification engine (spec 4.6): four delivery channels and a
// per-category preference matrix kept on users.notificationPrefs.

export const NOTIFY_CHANNELS = [
  { key: 'dashboard', label: 'Dashboard', help: 'Bell alerts and banners while you are signed in.' },
  { key: 'whatsapp', label: 'WhatsApp', help: 'Templated messages via WhatsApp Business.' },
  { key: 'email', label: 'Email', help: 'Branded emails with full details and receipts.' },
  { key: 'sms', label: 'SMS', help: 'Short texts for time-critical updates.' },
];

export const NOTIFY_CATEGORIES = [
  { key: 'jobs', label: 'Job alerts', help: 'New enquiries, messages, quote locks and visit times.', roles: ['customer', 'trader'] },
  { key: 'assignments', label: 'Job assignments', help: 'Work dispatched to you or your roster.', roles: ['trader'] },
  { key: 'verification', label: 'Verification updates', help: 'AI screening results and manual review decisions.', roles: ['trader'] },
  { key: 'payments', label: 'Invoices & payments', help: 'Klarna invoices, receipts, payouts and subscription billing.', roles: ['customer', 'trader'] },
  { key: 'community', label: 'Community mentions', help: 'Mentions and replies in your company channels.', roles: ['trader'] },
  { key: 'reviews', label: 'Reviews & mediation', help: 'New reviews, replies and mediation room updates.', roles: ['customer', 'trader'] },
  { key: 'account', label: 'Account & security', help: 'Sign-ins, warnings and platform notices.', roles: ['customer', 'trader', 'admin'] },
];

export const categoriesForRole = (role) => NOTIFY_CATEGORIES.filter((c) => c.roles.includes(role === 'admin' ? 'admin' : role));

const row = (dashboard, whatsapp, email, sms) => ({ dashboard, whatsapp, email, sms });

/** Sensible defaults: everything on the dashboard, email for money, SMS/WhatsApp for urgent work */
export const defaultNotificationPrefs = () => ({
  jobs: row(true, true, true, false),
  assignments: row(true, true, false, true),
  verification: row(true, false, true, false),
  payments: row(true, false, true, false),
  community: row(true, false, false, false),
  reviews: row(true, false, true, false),
  account: row(true, false, true, false),
});

export const allChannelsPrefs = () =>
  Object.fromEntries(NOTIFY_CATEGORIES.map((c) => [c.key, row(true, true, true, true)]));

/** Map the legacy { email, sms, push } toggles onto the matrix */
export const prefsFromLegacy = (legacy) => {
  const base = defaultNotificationPrefs();
  if (!legacy) return base;
  return Object.fromEntries(
    Object.entries(base).map(([k, r]) => [
      k,
      { ...r, dashboard: legacy.push !== false || k === 'account', email: legacy.email !== false && r.email, sms: !!legacy.sms && r.sms },
    ])
  );
};

/** Infer a category from the notification's link when the sender did not name one */
export const categoryForLink = (link = '', text = '') => {
  const l = String(link);
  const t = String(text).toLowerCase();
  if (/mediation|review/.test(l) || /review/.test(t)) return 'reviews';
  if (/community/.test(l) || /mentioned/.test(t)) return 'community';
  if (/company-work|workforce|dispatch/.test(l) || /assigned you|roster|dispatch/.test(t)) return 'assignments';
  if (/verification|storefront/.test(l) || /verif|document|kyc/.test(t)) return 'verification';
  if (/billing|payments|payout/.test(l) || /paid|invoice|payout|refund|subscription|payment/.test(t)) return 'payments';
  if (/jobs|leads|messages/.test(l)) return 'jobs';
  return 'account';
};

/** Channels a notification goes out on for this user */
export const channelsFor = (user, category) => {
  const prefs = user?.notificationPrefs || prefsFromLegacy(user?.notifyPrefs);
  const r = prefs[category] || prefs.account || { dashboard: true };
  const out = NOTIFY_CHANNELS.filter((c) => r[c.key]).map((c) => c.key);
  // Account and security notices always reach the dashboard
  return out.length ? out : ['dashboard'];
};
