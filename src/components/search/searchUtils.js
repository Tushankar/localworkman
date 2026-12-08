import bannerCctv from '../../assets/uk_banner_cctv.jpg';
import bannerInteriors from '../../assets/uk_banner_interiors.jpg';
import bannerRemovals from '../../assets/uk_banner_removals.jpg';
import { hasRegistration, MIN_CERT_OPTIONS, verifiedCerts } from '../../constants/qualifications';

export const ACCOUNT_TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'sole_trader', label: 'Sole traders' },
  { value: 'company', label: 'Limited companies' },
];

export const RADIUS_PRESETS = [1, 3, 5, 10, 25, 50];
export const RADIUS_MIN = 1;
export const RADIUS_MAX = 50;
export const DEFAULT_RADIUS = 10;
export const FAST_REPLY_MINS = 15;

export const QUICK_TRADES = ['Plumber', 'Electrician', 'Boiler', 'Locksmith', 'Builder'];

export const RATING_OPTIONS = [
  { value: 0, label: 'Any' },
  { value: 4.5, label: '4.5+' },
  { value: 4.8, label: '4.8+' },
];

// Trade registrations and minimum qualification grade (spec 4.1). Both test only
// certifications our verification team approved, plus the legacy `cert` line.
export { MIN_CERT_OPTIONS, REGISTRATIONS } from '../../constants/qualifications';

/** Provider holds every selected registration */
export function matchesRegistrations(trader, ids) {
  if (!ids.length) return true;
  return ids.every((id) => hasRegistration(trader, id));
}

/** Provider meets the chosen minimum certification ('any' passes everyone) */
export function meetsMinCert(trader, value) {
  if (!value || value === 'any') return true;
  const opt = MIN_CERT_OPTIONS.find((o) => o.value === value);
  return opt ? opt.test(verifiedCerts(trader)) : true;
}

export const isMinCertValue = (value) => MIN_CERT_OPTIONS.some((o) => o.value === value);

export function getTraderThumb(trader) {
  const cat = (trader?.category || '').toLowerCase();
  if (cat.includes('plumb') || cat.includes('gas') || cat.includes('boiler') || cat.includes('heat')) {
    return 'https://images.unsplash.com/photo-1676210134188-4c05dd172f89?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('electr') || cat.includes('ev')) {
    return 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('lock') || cat.includes('secur')) {
    return bannerCctv;
  }
  if (cat.includes('build') || cat.includes('paint') || cat.includes('carp') || cat.includes('loft')) {
    return 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('remov') || cat.includes('clean')) {
    return bannerRemovals;
  }
  return bannerInteriors;
}

/** "£5M Public Liability (AXA UK)" → "£5M, AXA UK"; falls back to the raw text */
export function formatLiability(insurance) {
  if (!insurance) return null;
  const amount = insurance.match(/£\s?[\d.]+\s?[MK]/i)?.[0]?.replace(/\s/g, '');
  const provider = insurance.match(/\(([^)]+)\)/)?.[1];
  if (amount && provider) return `${amount}, ${provider}`;
  return amount || insurance;
}

export function phoneHref(phone = '') {
  return `tel:${String(phone).replace(/[^\d+]/g, '')}`;
}

/** The next distance preset above the current radius, or null at the top */
export function nextRadiusPreset(rad) {
  return RADIUS_PRESETS.find((r) => r > rad) ?? null;
}

export const SORT_NOTES = {
  recommended: 'Ranked by AI match: grade, rating, reply time and distance',
  distance: 'Nearest first',
  rating: 'Highest rated first',
  callout: 'Lowest call-out fee first',
};

export function parseCalloutNumber(callout = '') {
  const num = Number(String(callout).replace(/[^\d.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 999;
}
