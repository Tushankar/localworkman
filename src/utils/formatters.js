export const formatGBP = (amount) => {
  const num = Number(amount || 0);
  return `£${num.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatNumberGB = (num) => {
  return Number(num || 0).toLocaleString('en-GB');
};

// VAT portion of a VAT-inclusive gross amount at 20%
export const vatOf = (gross) => Number(gross || 0) / 6;

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'LW';

export const getStageBadgeClass = (stage, variant = 'shared') => {
  if (variant === 'legacy') {
    if (stage === 'PAID & CLOSED') return 'is-paid';
    if (stage === 'WORK COMPLETED') return 'is-done';
    if (stage === 'SCHEDULED') return 'is-sch';
    if (stage === 'IN NEGOTIATION') return 'is-neg';
    return 'is-new';
  }
  if (stage === 'PAID & CLOSED') return 'paid';
  if (stage === 'WORK COMPLETED') return 'done';
  if (stage === 'SCHEDULED') return 'sch';
  if (stage === 'IN NEGOTIATION') return 'neg';
  if (stage === 'CANCELLED' || stage === 'DECLINED') return 'off';
  return 'new';
};

export const KLARNA_LABELS = {
  paynow: 'Pay Now',
  pay30: 'Pay in 30 Days',
  split3: 'Pay in 3 (0% APR)',
};
