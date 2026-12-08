// Customer-side derivations over the marketplace data. Pure, no React.

import { CLOSED_STAGES } from '../../constants/defaultState';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';

export const isOpenStage = (s) => s === 'NEW INQUIRY' || s === 'IN NEGOTIATION';

export const JOB_FILTERS = {
  all: () => true,
  open: (j) => isOpenStage(j.stage),
  scheduled: (j) => j.stage === 'SCHEDULED',
  toPay: (j) => j.stage === 'WORK COMPLETED' && j.invoice?.status === 'DUE',
  closed: (j) => CLOSED_STAGES.includes(j.stage),
};

export const agreedTotal = (j) => (j.proposal?.status === 'LOCKED' ? j.proposal.total : null);

/**
 * What, if anything, this job is waiting on the customer for.
 * Returns { tone, text, action, to } or null.
 */
export const needsAction = (j) => {
  const base = `/customer/jobs/${j.id}`;
  if (j.dispute?.status === 'open') {
    return { tone: 'danger', text: `Dispute ${j.dispute.id} is open. Our team replies within 48 hours.`, action: 'View dispute', to: base };
  }
  if (j.stage === 'WORK COMPLETED' && j.invoice?.status === 'DUE') {
    return { tone: 'warn', text: `Invoice ${j.invoice.number} for ${formatGBP(j.invoice.amount)} is due by ${fmtDate(j.invoice.dueAt)}.`, action: 'Pay with Klarna', to: `${base}?pay=1` };
  }
  if (j.proposal?.status === 'SENT' && isOpenStage(j.stage)) {
    return { tone: 'sch', text: `${j.traderName} quoted ${formatGBP(j.proposal.total)}, arriving ${j.proposal.arrival}.`, action: 'Review quote', to: base };
  }
  if (j.proposal?.status === 'COUNTERED') {
    return { tone: 'neg', text: `Your ${formatGBP(j.proposal.counter?.amount)} counter-offer is with ${j.traderName}.`, action: 'Open chat', to: base };
  }
  if (j.stage === 'PAID & CLOSED' && j.klarna?.status === 'PAID' && !j.review) {
    return { tone: 'ok', text: `Paid. Tell others how ${j.traderName} did.`, action: 'Leave a review', to: `${base}#review` };
  }
  if (j.review?.status === 'REVISION_ALLOWED' && j.review.disputeId) {
    return { tone: 'neg', text: `The mediator has invited you to revise your review of ${j.traderName}.`, action: 'Revise review', to: `/customer/mediation/${j.review.disputeId}` };
  }
  return null;
};

export const DRAFT_KEY = 'lw_quote_draft';

export const readDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
  } catch {
    return null;
  }
};

export const writeDraft = (d) => {
  try {
    if (d) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Storage full or blocked: the wizard still works for this visit
  }
};

export const normalisePostcode = (p) => {
  const c = String(p || '').toUpperCase().replace(/\s+/g, '');
  return c.length > 3 ? `${c.slice(0, -3)} ${c.slice(-3)}` : c;
};
