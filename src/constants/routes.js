export const ROUTES = {
  HOME: '/',
  SEARCH: '/search',
  PRICING: '/pricing',
  LEADS: '/leads',
  TRUST_SAFETY: '/trust-safety',
  TRADER_PROFILE: '/trader-profile',
  LOGIN: '/login',
  SIGNUP: '/signup',
  SIGNUP_TRADER: '/signup?role=trader',
  FORGOT_PASSWORD: '/forgot-password',
  JOIN: '/join',
  REQUEST_QUOTE: '/request-quote',
  ABOUT: '/about',
  HELP: '/help',
  ADVERTISE: '/advertise',
  CAREERS: '/careers',
  GUIDES: '/guides',
  TERMS: '/legal/terms',
  PRIVACY: '/legal/privacy',
  COOKIES: '/legal/cookies',
  COMPLAINTS: '/legal/complaints',
  CUSTOMER: '/customer',
  TRADER: '/trader',
  ADMIN: '/admin',
};

/** Build a /search URL. Empty values are left out so links stay short and shareable. */
export function searchPath({ q, city, radius } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (city) params.set('city', city);
  if (radius) params.set('radius', String(radius));
  const qs = params.toString();
  return qs ? `${ROUTES.SEARCH}?${qs}` : ROUTES.SEARCH;
}
