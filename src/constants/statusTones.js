// One mapping from domain status to badge tone, shared by every portal so the
// same status always looks the same. Tones map to `.pt-badge--{tone}` in
// portal.css; 'neutral' (or any unknown tone) falls back to the base badge.

export const STAGE_TONE = {
  'NEW INQUIRY': 'new',
  'IN NEGOTIATION': 'neg',
  SCHEDULED: 'sch',
  'WORK COMPLETED': 'done',
  'PAID & CLOSED': 'paid',
  CANCELLED: 'off',
  DECLINED: 'off',
};

/** Trader subscription status */
export const SUB_TONE = { active: 'ok', past_due: 'warn', paused: 'danger', incomplete: 'off', canceled: 'off' };

/** Trader identity / credential verification */
export const KYC_TONE = { verified: 'ok', pending: 'warn', rejected: 'danger' };

/** A single uploaded verification document */
export const DOC_TONE = { approved: 'ok', pending: 'warn', rejected: 'danger' };

/** Klarna payout to the trader */
export const PAYOUT_TONE = { processing: 'warn', paid_out: 'ok', reversed: 'danger' };

/** Klarna payment collected from the customer */
export const KLARNA_TONE = { PAID: 'ok', UNPAID: 'off', REFUNDED: 'danger' };

/** Seat role on a trader team */
export const ROLE_TONE = { owner: 'info', admin: 'sch', engineer: 'neutral' };
