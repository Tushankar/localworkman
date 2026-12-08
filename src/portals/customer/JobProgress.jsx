// The customer's job ledger pieces: a five-step progress track and the
// next step for the customer, shared by the overview and My jobs.

import { Link } from 'react-router-dom';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { agreedTotal, needsAction } from './customerData';

const STEPS = ['Request', 'Quote', 'Agreed', 'Work done', 'Paid'];

/** Where a job sits on the request, quote, agreed, work done, paid track. */
export function jobStep(j) {
  if (j.dispute?.status === 'open') {
    const current = j.stage === 'PAID & CLOSED' ? 4 : j.stage === 'WORK COMPLETED' ? 4 : 3;
    return { current, complete: false, tone: 'danger', label: `Dispute ${j.dispute.id} open` };
  }
  switch (j.stage) {
    case 'NEW INQUIRY':
      return { current: 1, complete: false, tone: '', label: 'Waiting for a quote' };
    case 'IN NEGOTIATION':
      if (j.proposal?.status === 'COUNTERED') return { current: 1, complete: false, tone: '', label: 'Counter-offer sent' };
      return { current: 1, complete: false, tone: '', label: j.proposal ? `Quote v${j.proposal.version} received` : 'In discussion' };
    case 'SCHEDULED':
      return { current: 3, complete: false, tone: '', label: 'Scheduled' };
    case 'WORK COMPLETED':
      return j.invoice?.status === 'DUE'
        ? { current: 4, complete: false, tone: 'warn', label: `Invoice due ${fmtDate(j.invoice.dueAt)}` }
        : { current: 4, complete: false, tone: '', label: 'Work done' };
    case 'PAID & CLOSED':
      return { current: 5, complete: true, tone: 'ok', label: 'Paid and closed' };
    case 'CANCELLED':
      return { current: -1, complete: false, tone: 'muted', label: 'Cancelled' };
    case 'DECLINED':
      return { current: -1, complete: false, tone: 'muted', label: 'Declined by trader' };
    default:
      return { current: 0, complete: false, tone: '', label: j.stage };
  }
}

export function JobTrack({ job, wide = false }) {
  const s = jobStep(job);
  const ended = s.current === -1;
  return (
    <div className={`cu-track${wide ? ' cu-track--wide' : ''}`}>
      <span className="cu-track-bar" role="img" aria-label={ended ? s.label : s.complete ? 'All 5 steps complete' : `Step ${s.current + 1} of 5: ${STEPS[s.current]}`}>
        {STEPS.map((name, i) => (
          <i
            key={name}
            className={ended ? '' : s.complete ? 'is-ok' : i < s.current ? 'is-done' : i === s.current ? 'is-current' : ''}
          />
        ))}
      </span>
      <span className={`cu-track-label${s.tone ? ` is-${s.tone}` : ''}`}>{s.label}</span>
    </div>
  );
}

/** Amount cell: the locked price, else the quote on the table. */
export function JobAmount({ job }) {
  const agreed = agreedTotal(job);
  if (job.invoice?.status === 'PAID') {
    return (
      <>
        <span className="pt-strong">{formatGBP(job.invoice.amount)}</span>
        <small>paid with Klarna</small>
      </>
    );
  }
  if (agreed != null) {
    return (
      <>
        <span className="pt-strong">{formatGBP(agreed)}</span>
        <small>agreed{job.proposal?.version > 1 ? `, v${job.proposal.version}` : ''}</small>
      </>
    );
  }
  if (job.proposal?.total) {
    return (
      <>
        <span>{formatGBP(job.proposal.total)}</span>
        <small>quoted</small>
      </>
    );
  }
  return <small>No quote yet</small>;
}

/** What the customer does next: an action when the job waits on them, else a plain fact. */
export function NextStep({ job }) {
  const need = needsAction(job);
  if (need) {
    return (
      <Link to={need.to} className="lw-btn lw-btn-outline lw-btn-sm cu-next-btn" onClick={(e) => e.stopPropagation()}>
        {need.action === 'Pay with Klarna' && job.invoice ? `Pay ${formatGBP(job.invoice.amount)}` : need.action}
      </Link>
    );
  }
  if (job.stage === 'SCHEDULED' && job.proposal?.arrival) return <span className="cu-next-text">Visit {job.proposal.arrival}</span>;
  if (job.stage === 'NEW INQUIRY') return <span className="cu-next-text">{job.traderName} is preparing a quote</span>;
  if (job.review?.status === 'PENDING_MEDIATION') return <span className="cu-next-text">Review held for mediation</span>;
  if (job.review?.status === 'removed') return <span className="cu-next-text">Review removed after mediation</span>;
  if (job.review) return <span className="cu-next-text">You rated {job.review.rating} stars</span>;
  if (job.stage === 'CANCELLED' || job.stage === 'DECLINED') return <span className="cu-next-text">Nothing to do</span>;
  return <span className="cu-next-text">Nothing to do yet</span>;
}
