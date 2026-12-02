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

export const KLARNA_LABELS = {
  paynow: 'Pay Now',
  pay30: 'Pay in 30 Days',
  split3: 'Pay in 3 (0% APR)',
};

/** Klarna Pay in 3 schedule: 3 equal instalments, the last one absorbs rounding */
export const splitInThree = (total) => {
  const part = Math.floor((total / 3) * 100) / 100;
  return [part, part, Math.round((total - part * 2) * 100) / 100];
};
