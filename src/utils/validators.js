// Shared input patterns. Server-side company/VAT rules live with the service
// (COMPANY_NUMBER_RE, VAT_NUMBER_RE in marketplaceService) and are re-exported here.

export { COMPANY_NUMBER_RE, VAT_NUMBER_RE } from '../services/marketplaceService';

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Full UK postcode, e.g. "NW1 7HU" (space optional) */
export const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

/** Outward code / postcode district only, e.g. "NW1", "SE25" (expects upper case) */
export const OUTWARD_CODE = /^[A-Z]{1,2}\d[A-Z\d]?$/;

/** Outward code of a UK postcode: "NW1 7HU" -> "NW1" */
export const outwardCode = (pc = '') => String(pc).trim().toUpperCase().split(/\s+/)[0] || 'Unknown';
