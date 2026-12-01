import bannerCctv from '../../assets/uk_banner_cctv.jpg';
import bannerInteriors from '../../assets/uk_banner_interiors.jpg';
import bannerRemovals from '../../assets/uk_banner_removals.jpg';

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

export const ACCREDITATIONS = [
  { id: 'gas-safe', label: 'Gas Safe Register', match: /gas\s*safe/i },
  { id: 'niceic', label: 'NICEIC', match: /niceic/i },
  { id: 'fmb', label: 'Federation of Master Builders', match: /\bfmb\b/i },
  { id: 'mla', label: 'Master Locksmiths (MLA)', match: /\bmla\b/i },
  { id: 'safecontractor', label: 'SafeContractor', match: /safecontractor/i },
];

export function matchesAccreditation(trader, ids) {
  if (!ids.length) return true;
  return ACCREDITATIONS.some((a) => ids.includes(a.id) && a.match.test(trader.cert || ''));
}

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

export function parseCalloutNumber(callout = '') {
  const num = Number(String(callout).replace(/[^\d.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 999;
}
