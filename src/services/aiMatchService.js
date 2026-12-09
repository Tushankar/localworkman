// Admin-configurable AI recommendation engine (spec 4.7A)
// Score = W1·Certification grade + W2·Rating + W3·Response speed + W4·Proximity + W5·Boost/Subscription tier
// Weights and natural-language rules come from the active `ai_recommendation_logic`
// policy version (Admin → AI rules), hot-swapped without a deploy.

import { gradeLabel, REGISTRATIONS, topGradeLabel, topGradeRank, verifiedCerts } from '../constants/qualifications';

export const DEFAULT_WEIGHTS = { w1: 25, w2: 30, w3: 15, w4: 20, w5: 10 };

export const WEIGHT_FACTORS = [
  { key: 'w1', label: 'Certification grade', help: 'Highest verified NVQ / college grade, plus approved trade registrations.' },
  { key: 'w2', label: 'Rating', help: 'Average rating, pulled towards the platform mean until a provider has enough reviews.' },
  { key: 'w3', label: 'Response speed', help: 'Average time to first reply on new enquiries.' },
  { key: 'w4', label: 'Proximity', help: 'Distance from the customer relative to the search radius.' },
  { key: 'w5', label: 'Boost / subscription tier', help: 'Company tier and admin-promoted placement.' },
];

// Bayesian average pulls traders with few reviews towards the platform mean
const bayesianRating = (rating, count, priorMean = 4.5, priorWeight = 20) =>
  (priorMean * priorWeight + rating * count) / (priorWeight + count);

/** The live recommendation policy, or null when none is published yet */
export const activeRecommendationPolicy = (state) =>
  (state?.adminPolicies || []).find((p) => p.policyType === 'ai_recommendation_logic' && p.status === 'active') || null;

/** Weights to rank with: the active policy, then settings.aiWeights, then defaults */
export const activeWeights = (state) => ({
  ...DEFAULT_WEIGHTS,
  ...(state?.settings?.aiWeights || {}),
  ...(activeRecommendationPolicy(state)?.activeRules?.weights || {}),
});

/**
 * Parse natural-language policy lines into ranking adjustments. Each line is
 * one rule, e.g. "Boost Gas Safe +8", "Prefer NVQ Level 3 by 5",
 * "Demote unverified insurance -10". Unparsed lines are kept as notes (the
 * live engine passes them to the LLM; the mock only applies the parsed ones).
 */
export const parseNlRules = (text = '') =>
  String(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const m = line.match(/^(boost|prefer|promote|demote|penali[sz]e|lower)\s+(.+?)\s+(?:by\s+)?([+-]?\d{1,2})\s*(?:points?|pts)?\.?$/i);
      if (!m) return { line, parsed: false };
      const negative = /^(demote|penali|lower)/i.test(m[1]);
      const pts = Math.abs(Number(m[3]));
      return { line, parsed: true, term: m[2].toLowerCase(), points: negative ? -pts : pts };
    });

const traderText = (trader) =>
  [trader.name, trader.category, trader.area, trader.cert, ...verifiedCerts(trader).map((c) => `${c.title} ${c.gradeLevel} ${gradeLabel(c.gradeLevel)}`), trader.accountType === 'company' ? 'company' : 'sole trader', trader.boost ? 'promoted' : '']
    .join(' ')
    .toLowerCase();

/**
 * @param trader      the provider
 * @param radiusMiles active search radius
 * @param queryTerm   the customer's search text (small relevance bonus)
 * @param weights     { w1..w5 }
 * @param rules       parsed NL rules from parseNlRules (optional)
 */
export const computeAIScore = (trader, radiusMiles, queryTerm, weights = DEFAULT_WEIGHTS, rules = []) => {
  const w = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  const sum = w.w1 + w.w2 + w.w3 + w.w4 + w.w5 || 1;

  const rank = topGradeRank(trader);
  const hasReg = REGISTRATIONS.some((r) => verifiedCerts(trader).some((c) => r.match.test(c.title)) || r.match.test(trader.cert || ''));
  const cert = Math.min(100, Math.max(10, rank * 20 + (hasReg ? 20 : 0)));
  const rating = (bayesianRating(trader.rating || 0, trader.reviews || 0) / 5) * 100;
  const speed = Math.max(30, 100 - (trader.avgReplyMins || 30) * 1.4);
  const proximity = Math.max(10, 100 - ((trader.distance || 0) / Math.max(1, radiusMiles || 10)) * 70);
  const boost = Math.min(100, (trader.accountType === 'company' ? 40 : 20) + (trader.boost ? 60 : 0));

  const term = (queryTerm || '').toLowerCase();
  const relevance = term && traderText(trader).includes(term) ? 3 : 0;

  const text = traderText(trader);
  const applied = (rules || []).filter((r) => r.parsed && text.includes(r.term));
  const ruleDelta = applied.reduce((a, r) => a + r.points, 0);

  const base = (w.w1 * cert + w.w2 * rating + w.w3 * speed + w.w4 * proximity + w.w5 * boost) / sum;
  const pct = Math.max(1, Math.min(99, Math.round(base + relevance + ruleDelta)));

  return {
    pct,
    cert: Math.round(cert),
    rating: Math.round(rating),
    speed: Math.round(speed),
    proximity: Math.round(proximity),
    boost: Math.round(boost),
    applied: applied.map((r) => r.line),
    // legacy keys read by older screens
    rb: Math.round(rating),
    cspeed: Math.round(speed),
    pgeo: Math.round(proximity),
  };
};

/** Score with whatever policy is live in the given state */
export const scoreWithPolicy = (state, trader, radiusMiles, queryTerm) => {
  const policy = activeRecommendationPolicy(state);
  return computeAIScore(trader, radiusMiles, queryTerm, activeWeights(state), parseNlRules(policy?.activeRules?.nlRules));
};

/** "AI Top Pick: Level 3 Certified • 99% On-Time • 1.1 mi away" */
export const recommendationHeadline = (trader, ai, index = 0) => {
  const parts = [];
  const grade = topGradeLabel(trader);
  if (grade) parts.push(grade);
  else if (trader.cert) parts.push(trader.cert.replace(/\s*#.*$/, ''));
  if (trader.reliability) parts.push(`${trader.reliability}% On-Time`);
  if (trader.distance != null) parts.push(`${trader.distance} mi away`);
  const lead = trader.boost ? 'Promoted' : index === 0 ? 'AI Top Pick' : 'Recommended';
  return `${lead}: ${parts.join(' • ')}`;
};

export const matchReasons = (trader, ai) => {
  const reasons = [];
  if (ai.pct >= 90) reasons.push('Top Match');
  const grade = topGradeLabel(trader);
  if (grade) reasons.push(grade);
  if (trader.avgReplyMins <= 10) reasons.push(`Avg reply ${trader.avgReplyMins} mins`);
  if (trader.reliability >= 95) reasons.push(`${trader.reliability}% completion`);
  reasons.push(`${trader.distance} miles away`);
  return reasons;
};
