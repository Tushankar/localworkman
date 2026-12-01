// Weighted AI Match Algorithm (Spec Section 4.2)
// Score = W1·R_B + W2·S_NLP + W3·C_Speed + W4·J_Rel + W5·P_Geo   (weights editable in Admin → Settings)

const DEFAULT_WEIGHTS = { w1: 30, w2: 25, w3: 20, w4: 15, w5: 10 };

// Bayesian average pulls traders with few reviews towards the platform mean
const bayesianRating = (rating, count, priorMean = 4.5, priorWeight = 20) =>
  (priorMean * priorWeight + rating * count) / (priorWeight + count);

export const computeAIScore = (trader, radiusMiles, queryTerm, weights = DEFAULT_WEIGHTS) => {
  const w = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  const sum = w.w1 + w.w2 + w.w3 + w.w4 + w.w5 || 1;

  const rScore = (bayesianRating(trader.rating || 0, trader.reviews || 0) / 5) * 100;
  const termLow = (queryTerm || '').toLowerCase();
  const sBonus =
    termLow &&
    ((trader.category || '').toLowerCase().includes(termLow) ||
      (trader.name || '').toLowerCase().includes(termLow))
      ? 3
      : 0;
  const sScore = Math.min(100, (trader.nlp || 70) + sBonus);
  const cScore = Math.max(40, 100 - (trader.avgReplyMins || 30) * 1.4);
  const jScore = trader.reliability || 80;
  const pScore = Math.max(20, 100 - ((trader.distance || 0) / Math.max(1, radiusMiles)) * 60);

  const total = Math.round(
    (w.w1 * rScore + w.w2 * sScore + w.w3 * cScore + w.w4 * jScore + w.w5 * pScore) / sum
  );

  return {
    pct: Math.min(99, total),
    rb: Math.round(rScore),
    snlp: Math.round(sScore),
    cspeed: Math.round(cScore),
    jrel: Math.round(jScore),
    pgeo: Math.round(pScore),
  };
};

export const matchReasons = (trader, ai) => {
  const reasons = [];
  if (ai.pct >= 90) reasons.push('Top Match');
  if (trader.avgReplyMins <= 10) reasons.push(`Avg reply ${trader.avgReplyMins} mins`);
  if (trader.reliability >= 95) reasons.push(`${trader.reliability}% completion`);
  reasons.push(`${trader.distance} miles away`);
  return reasons;
};
