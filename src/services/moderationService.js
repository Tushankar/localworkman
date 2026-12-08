// Client-side AI Moderation Engine (Spec Module 4.4)
// 1. Text normalisation & obfuscation stripping  2. Abuse classifier  3. Regex + semantic contact detection

const DIGIT_WORDS = [
  [/\b(zero|oh|nought)\b/g, '0'],
  [/\bone\b/g, '1'],
  [/\btwo\b/g, '2'],
  [/\bthree\b/g, '3'],
  [/\bfour\b/g, '4'],
  [/\bfive\b/g, '5'],
  [/\bsix\b/g, '6'],
  [/\bseven\b/g, '7'],
  [/\beight\b/g, '8'],
  [/\bnine\b/g, '9'],
];

const ABUSE = /(stupid|idiot|moron|ripoff|bastard|shit|fuck|bitch|wanker|twat|cunt|scumbag)/;

export const normaliseText = (raw) => {
  let t = String(raw || '').toLowerCase();
  DIGIT_WORDS.forEach(([re, d]) => {
    t = t.replace(re, d);
  });
  return t
    .replace(/\[at\]|\(at\)|\sat\s/g, '@')
    .replace(/\[dot\]|\(dot\)|\sdot\s/g, '.')
    .replace(/[\s\-()_]/g, '');
};

/**
 * @param {string} rawText
 * @param {object} opts
 *   rules: settings.moderation
 *   contactAllowed: true once the booking is confirmed (if rules allow it)
 */
export const moderateText = (rawText, { rules = {}, contactAllowed = false, blockedPhrases = [] } = {}) => {
  const r = { abuse: true, contactLeak: true, offPlatform: true, ...rules };
  const text = String(rawText || '').trim();
  const normalized = normaliseText(text);
  const compact = normalized.replace(/\./g, '');

  if (r.abuse && ABUSE.test(compact)) {
    return { allowed: false, category: 'Profanity / Harassment', trigger: 'Abusive language classifier' };
  }

  // Phrases from the Super Admin's active moderation guideline document (spec 4.7B.1)
  const lower = text.toLowerCase();
  const phrase = blockedPhrases.find((p) => p && lower.includes(p));
  if (phrase) return { allowed: false, category: 'Guideline breach', trigger: `Guideline phrase “${phrase}”` };

  if (contactAllowed) return { allowed: true };

  if (r.contactLeak) {
    if (/(?:\+?44\d{9,10}|07\d{9}|0[12]\d{8,9}|\d{10,})/.test(compact)) {
      return { allowed: false, category: 'Contact Leakage', trigger: 'UK phone number / obfuscated digits' };
    }
    if (
      /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text) ||
      /[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/.test(normalized) ||
      /@(gmail|hotmail|outlook|yahoo|icloud)/.test(normalized)
    ) {
      return { allowed: false, category: 'Contact Leakage', trigger: 'Email address detected' };
    }
  }

  if (r.offPlatform) {
    if (/(whatsapp|telegram|signal|wa\.me|https?:\/\/|www\.|\.co\.uk|\.com\b|cashinhand|paycash|banktransfer|paypal\.me)/.test(normalized)) {
      return { allowed: false, category: 'Anti-Circumvention', trigger: 'External link / off-platform payment' };
    }
  }

  return { allowed: true };
};

/** The live moderation guideline document (latest active version), or null */
export const activeGuidelines = (state) =>
  (state?.adminPolicies || []).find((p) => p.policyType === 'ai_moderation_guidelines' && p.status === 'active') || null;

/**
 * Blocked phrases declared in the active guideline document. A line such as
 * "Blocked phrases: cash only, deposit to my account" adds each phrase. The
 * live system passes the whole document to the OpenAI moderation prompt; this
 * mock applies the explicit phrase list so the demo is deterministic.
 */
export const guidelinePhrases = (state) => {
  const doc = activeGuidelines(state)?.activeRules?.document || '';
  return doc
    .split(/\r?\n/)
    .filter((l) => /^\s*blocked phrases?\s*:/i.test(l))
    .flatMap((l) => l.replace(/^\s*blocked phrases?\s*:/i, '').split(','))
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
};
