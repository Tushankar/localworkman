import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTeam } from './common';
import { hasTraderPermission, isCompany, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { AlertIcon, ChatIcon, DownloadIcon, ReceiptIcon } from '../../components/Icons';
import '../../styles/trader-room.css';
import { ARRIVAL_WINDOWS, CLOSED_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadInvoicePDF, downloadJobDossierPDF } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS, vatOf } from '../../utils/formatters';
import { fmtDate, fmtDateTime } from '../../utils/time';
import { ChatThread, Composer } from '../../portal/job/ChatThread';
import {
  Badge,
  Banner,
  Dialog,
  ErrorState,
  Field,
  MoneyInput,
  Panel,
  Skeleton,
  StageProgress,
  Timeline,
  useLoad,
} from '../../portal/ui';
import { PayoutBadge } from '../../portal/badges';

const PICK = '__pick__';

const composeArrival = (date, time) => {
  if (!date) return '';
  const d = new Date(`${date}T${time || '09:00'}`);
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day}, ${time || '09:00'}`;
};

export default function TraderJobRoom() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { myJobs, canManageBusiness, respondToCounter } = useMarketplace();
  const job = myJobs.find((j) => j.id === id);
  const loading = useLoad(`job-${id}`);
  // Desktop: the room takes whatever height is left under the header (pure CSS flex, see
  // trader-room.css), so chat and aside each scroll inside and the page itself never scrolls.
  // Opening this page from a scrolled page starts it at the top.
  const roomRef = useRef(null);
  useLayoutEffect(() => {
    roomRef.current?.closest('.pt-body')?.scrollTo(0, 0);
  }, [loading, job?.id]);

  if (loading) {
    return (
      <div aria-busy="true">
        <Skeleton width="40%" height={28} />
        <div style={{ height: 8 }} />
        <Skeleton width="55%" />
        <div className="pt-room tr-room" style={{ marginTop: 'var(--space-md)' }}>
          <Skeleton height={520} style={{ borderRadius: 'var(--radius-card)' }} />
          <Skeleton height={420} style={{ borderRadius: 'var(--radius-card)' }} />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <Panel>
        <ErrorState
          title="We could not find that job."
          text={canManageBusiness ? 'It may belong to another trader, or the link is out of date.' : 'It may have been reassigned to someone else on your team.'}
          action={
            <Link to="/trader/leads" className="lw-btn lw-btn-outline">
              {canManageBusiness ? t('nav.leads') : t('nav.myJobs')}
            </Link>
          }
        />
      </Panel>
    );
  }

  const closed = CLOSED_STAGES.includes(job.stage);
  const listLabel = canManageBusiness ? t('nav.leads') : t('nav.myJobs');

  return (
    <>
      <header className="tr-room-head">
        <div className="tr-room-title">
          <nav className="pt-crumbs" aria-label="Breadcrumb">
            <Link to="/trader/leads">{listLabel}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{job.id}</span>
          </nav>
          <h1 title={job.title}>{job.title}</h1>
          <p>
            {job.customer}, {job.postcode}
            {job.distance ? ` (${job.distance})` : ''}. Requested {fmtDateTime(job.createdAt)}.
          </p>
        </div>
        <div className="tr-room-side">
          <StageProgress stage={job.stage} />
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => downloadJobDossierPDF(job)}>
            <DownloadIcon size={16} /> {t('trader.dossier')}
          </button>
        </div>
      </header>
      {job.dispute?.status === 'open' && (
        <Banner tone="warn" title={`Dispute ${job.dispute.id} is open`}>
          Raised by the {job.dispute.raisedBy}: “{job.dispute.reason}” Our team replies in this thread within 48 hours.
        </Banner>
      )}
      {job.dispute?.status === 'resolved' && (
        <Banner tone="ok" title={`Dispute ${job.dispute.id} resolved`}>
          {job.dispute.resolution}
        </Banner>
      )}
      <div className="pt-room tr-room" ref={roomRef}>
        <section className="pt-panel pt-chat" aria-label={`Conversation with ${job.customer}`}>
          <div className="pt-panel-head tr-chat-head">
            <div className="tr-chat-who">
              <h2>{job.customer}</h2>
              <p>Moderated conversation</p>
            </div>
            <Link to={`/trader/messages/${job.id}`} className="pt-link tr-chat-link">
              <ChatIcon size={16} /> {t('trader.openInMessages')}
            </Link>
          </div>
          {/* Counter-offers are answered in the deal panel, so the card in the thread carries no buttons */}
          <ChatThread job={job} viewer="trader" />
          <Composer job={job} disabled={closed && job.stage !== 'PAID & CLOSED'} disabledReason={`This job is ${job.stage.toLowerCase()}. The conversation is read-only.`} />
        </section>
        <div className="pt-stack tr-room-aside">
          <ActionPanel job={job} onAnswer={respondToCounter} />
          <AssignPanel job={job} />
          <Panel title="Job details">
            <dl className="pt-dl">
              <dt>Customer</dt>
              <dd>{job.customer}</dd>
              <dt>Address</dt>
              <dd>{['SCHEDULED', 'WORK COMPLETED', 'PAID & CLOSED'].includes(job.stage) ? `${job.address}, ${job.postcode}` : `${job.postcode} (full address after booking)`}</dd>
              <dt>Category</dt>
              <dd>{job.category}</dd>
              <dt>Urgency</dt>
              <dd>{job.urgency}</dd>
              <dt>Preferred</dt>
              <dd>{job.preferredWindow}</dd>
              <dt>Distance</dt>
              <dd>{job.distance}</dd>
            </dl>
            <p className="tr-desc">{job.description}</p>
            {job.photos?.length > 0 && (
              <div className="pt-thumbs" style={{ marginTop: 'var(--space-sm)' }}>
                {job.photos.map((p, i) => (
                  <a key={i} href={p.url || p} target="_blank" rel="noreferrer" className="pt-thumb">
                    <img src={p.url || p} alt={`Customer photo ${i + 1}`} width="88" height="88" />
                  </a>
                ))}
              </div>
            )}
          </Panel>
          <Panel title="Timeline">
            <Timeline items={(job.timeline || []).map((e) => ({ text: e.text, at: e.at, when: fmtDateTime(e.at) }))} />
          </Panel>
        </div>
      </div>
    </>
  );
}

function ActionPanel({ job, onAnswer }) {
  const { t } = useTranslation();
  const { myTrader, rawState } = useMarketplace();
  const p = job.proposal;

  if (job.stage === 'NEW INQUIRY' || job.stage === 'IN NEGOTIATION') {
    return <DealPanel job={job} onAnswer={onAnswer} />;
  }

  if (job.stage === 'SCHEDULED') {
    return (
      <Panel title="Booked" description={`${formatGBP(p.total)} locked for ${p.arrival}.`}>
        <CompleteJob job={job} />
      </Panel>
    );
  }

  if (job.stage === 'WORK COMPLETED') {
    return (
      <Panel
        title={`Invoice ${job.invoice?.number}`}
        description="Sent to the customer to pay with Klarna."
        footer={
          <div className="pt-row">
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadInvoicePDF(job, myTrader, rawState.settings.vatRate)}>
              <ReceiptIcon size={16} /> {t('trader.downloadInvoice')}
            </button>
            <DisputeButton job={job} />
          </div>
        }
      >
        <dl className="pt-dl">
          <dt>Amount</dt>
          <dd className="pt-num">{formatGBP(job.invoice?.amount)}</dd>
          <dt>Issued</dt>
          <dd>{fmtDate(job.invoice?.issuedAt)}</dd>
          <dt>Due</dt>
          <dd>{fmtDate(job.invoice?.dueAt)}</dd>
          <dt>Status</dt>
          <dd>
            <Badge tone="warn">Awaiting customer payment</Badge>
          </dd>
        </dl>
      </Panel>
    );
  }

  if (job.stage === 'PAID & CLOSED') {
    const ps = job.klarna?.payoutStatus;
    return (
      <Panel
        title="Paid"
        description={`Settled via Klarna (${KLARNA_LABELS[job.klarna?.option] || 'Klarna'}).`}
        footer={
          <div className="pt-row">
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadInvoicePDF(job, myTrader, rawState.settings.vatRate)}>
              <ReceiptIcon size={16} /> {t('trader.downloadInvoice')}
            </button>
            <DisputeButton job={job} />
          </div>
        }
      >
        <dl className="pt-dl">
          <dt>Invoice</dt>
          <dd>{job.invoice?.number}</dd>
          <dt>Amount</dt>
          <dd className="pt-num">{formatGBP(job.invoice?.amount)}</dd>
          {job.klarna?.refundedAmount > 0 && (
            <>
              <dt>Refunded</dt>
              <dd className="pt-num">
                {formatGBP(job.klarna.refundedAmount)} after dispute{job.klarna.payoutAmount != null ? `, payout ${formatGBP(job.klarna.payoutAmount)}` : ''}
              </dd>
            </>
          )}
          <dt>Klarna ref</dt>
          <dd>{job.klarna?.ref}</dd>
          <dt>Paid</dt>
          <dd>{fmtDate(job.klarna?.paidAt)}</dd>
          <dt>Payout</dt>
          <dd>
            <PayoutBadge status={ps} />
          </dd>
          <dt>Review</dt>
          <dd>{job.review ? `${job.review.rating} of 5` : 'Not yet reviewed'}</dd>
        </dl>
      </Panel>
    );
  }

  return (
    <Panel title={job.stage === 'DECLINED' ? 'You declined this lead' : 'The customer cancelled this job'}>
      <p className="pt-muted" style={{ margin: 0 }}>
        Nothing more to do here. The conversation stays on record for 6 years for HMRC.
      </p>
    </Panel>
  );
}

/**
 * The negotiation in one place: what you quoted, what the customer offered, the gap,
 * and the answer. A revised quote sits behind a disclosure once a quote exists, so the
 * decision stays above the fold.
 */
function DealPanel({ job, onAnswer }) {
  const { t } = useTranslation();
  const p = job.proposal;
  const countered = p?.status === 'COUNTERED' && p.counter;
  const [revising, setRevising] = useState(false);
  const headingId = useId();
  const formId = useId();

  if (!p) {
    return (
      <section className="pt-panel tr-deal" aria-labelledby={headingId}>
        <div className="pt-panel-head">
          <div>
            <h2 id={headingId}>{t('trader.quoteBuilder')}</h2>
            <p>A binding fixed price. The customer locks it with one click.</p>
          </div>
        </div>
        <div className="pt-panel-body">
          <QuoteBuilder job={job} primary />
        </div>
      </section>
    );
  }

  const gap = countered ? Math.round((p.total - p.counter.amount) * 100) / 100 : 0;
  const gapPct = countered && p.total ? Math.round((Math.abs(gap) / p.total) * 100) : 0;

  return (
    <section className={`pt-panel tr-deal ${countered ? 'is-countered' : ''}`} aria-labelledby={headingId}>
      <div className="pt-panel-head">
        <div>
          <h2 id={headingId}>{countered ? 'Counter-offer' : `Quote v${p.version} sent`}</h2>
          <p>{countered ? `${job.customer} wants a lower price.` : 'Waiting for the customer to accept, counter or decline.'}</p>
        </div>
        <Badge tone={countered ? 'warn' : 'info'}>{countered ? 'Your answer' : 'With customer'}</Badge>
      </div>
      <div className="pt-panel-body">
        <dl className="tr-deal-ledger">
          <div>
            <dt>Your quote, v{p.version}</dt>
            <dd>{formatGBP(p.total)}</dd>
          </div>
          {countered ? (
            <>
              <div className="is-offer">
                <dt>Customer offers</dt>
                <dd>{formatGBP(p.counter.amount)}</dd>
              </div>
              <div className="is-gap">
                <dt>Difference</dt>
                <dd>
                  {gap > 0 ? '−' : '+'}
                  {formatGBP(Math.abs(gap))} <small>{gapPct}% {gap > 0 ? 'lower' : 'higher'}</small>
                </dd>
              </div>
            </>
          ) : (
            <div>
              <dt>Arrival</dt>
              <dd className="is-text">{p.arrival}</dd>
            </div>
          )}
        </dl>
        {countered && p.counter.note && (
          <figure className="tr-deal-note">
            <blockquote>{p.counter.note}</blockquote>
            <figcaption>{job.customer}</figcaption>
          </figure>
        )}
        {countered && (
          <div className="tr-deal-actions">
            <button type="button" className="lw-btn lw-btn-primary" onClick={() => onAnswer(job.id, true)}>
              {t('trader.acceptCounter')}, {formatGBP(p.counter.amount)}
            </button>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => onAnswer(job.id, false)}>
              {t('trader.declineCounter')}
            </button>
          </div>
        )}
        <div className="tr-deal-revise">
          <button type="button" className="tr-disclosure" aria-expanded={revising} aria-controls={formId} onClick={() => setRevising((v) => !v)}>
            <span>{countered ? 'Or send a revised quote' : `Revise the quote, v${p.version + 1}`}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div id={formId} hidden={!revising}>
            <QuoteBuilder job={job} primary={!countered} />
          </div>
        </div>
      </div>
    </section>
  );
}

function QuoteBuilder({ job, primary = false }) {
  const { t } = useTranslation();
  const { rawState, sendQuote, declineLead } = useMarketplace();
  const prev = job.proposal;
  const [base, setBase] = useState(prev ? String(prev.base) : '');
  const [parts, setParts] = useState(prev ? String(prev.parts) : '0');
  const initialWindow = prev?.arrival && ARRIVAL_WINDOWS.includes(prev.arrival) ? prev.arrival : prev?.arrival ? PICK : job.preferredWindow && ARRIVAL_WINDOWS.includes(job.preferredWindow) ? job.preferredWindow : ARRIVAL_WINDOWS[0];
  const [windowSel, setWindowSel] = useState(initialWindow);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [notes, setNotes] = useState(prev?.notes || '');
  const [error, setError] = useState('');
  const [declineOpen, setDeclineOpen] = useState(false);
  const [reason, setReason] = useState('');

  const total = Math.round(((Number(base) || 0) + (Number(parts) || 0)) * 100) / 100;
  const pct = rawState.settings.moderation.priceAnomalyPct || 50;
  const anomaly = prev?.total && total > prev.total * (1 + pct / 100);
  const arrival = windowSel === PICK ? composeArrival(date, time) || (prev?.arrival && !ARRIVAL_WINDOWS.includes(prev.arrival) ? prev.arrival : '') : windowSel;
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const submit = (e) => {
    e.preventDefault();
    if (!(Number(base) > 0)) {
      setError('Enter the labour and call-out amount.');
      document.getElementById(`qb-base-${job.id}`)?.focus();
      return;
    }
    if (!arrival) {
      setError('Pick an arrival date.');
      document.getElementById(`qb-date-${job.id}`)?.focus();
      return;
    }
    const res = sendQuote.silent(job.id, { base, parts, arrival, notes });
    if (res.ok) setError('');
    else setError(res.error);
  };

  return (
    <>
      <form className="pt-form tr-qb" onSubmit={submit} noValidate>
        <div className="tr-qb-pair">
          <Field label={t('trader.labour')} htmlFor={`qb-base-${job.id}`}>
            {(a) => <MoneyInput {...a} value={base} onChange={setBase} />}
          </Field>
          <Field label={t('trader.parts')} htmlFor={`qb-parts-${job.id}`}>
            {(a) => <MoneyInput {...a} value={parts} onChange={setParts} />}
          </Field>
        </div>
        <Field
          label={t('trader.arrival')}
          htmlFor={`qb-win-${job.id}`}
          help={job.preferredWindow ? (windowSel === job.preferredWindow ? 'Matches the time the customer asked for.' : `Customer asked for ${job.preferredWindow}.`) : ''}
        >
          {(a) => (
            <select {...a} className="lw-select" value={windowSel} onChange={(e) => setWindowSel(e.target.value)}>
              {ARRIVAL_WINDOWS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
              <option value={PICK}>Pick a date and time</option>
            </select>
          )}
        </Field>
        {windowSel === PICK && (
          <div className="tr-qb-pair">
            <Field label="Date" htmlFor={`qb-date-${job.id}`}>
              {(a) => <input {...a} type="date" className="lw-input" min={today} value={date} onChange={(e) => setDate(e.target.value)} />}
            </Field>
            <Field label="Time" htmlFor={`qb-time-${job.id}`}>
              {(a) => <input {...a} type="time" className="lw-input" step="900" value={time} onChange={(e) => setTime(e.target.value)} />}
            </Field>
          </div>
        )}
        <Field label={t('trader.notes')} optional htmlFor={`qb-notes-${job.id}`} help="What is included. Contact details are removed.">
          {(a) => <textarea {...a} className="lw-textarea" rows={2} placeholder="Parts, certificates, what is not included" value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
        <div className="tr-qb-total" aria-live="polite">
          <span>Fixed total, inc. VAT</span>
          <strong>{formatGBP(total)}</strong>
          <small>VAT at 20%: {formatGBP(vatOf(total))}</small>
        </div>
        {anomaly && (
          <div className="pt-composer-note is-error" role="status">
            <AlertIcon size={14} /> This is more than {pct}% above your last quote of {formatGBP(prev.total)}. It will be flagged for review.
          </div>
        )}
        {error && (
          <div className="pt-help is-error" role="alert">
            {error}
          </div>
        )}
        <div className="tr-qb-actions">
          <button type="submit" className={`lw-btn ${primary ? 'lw-btn-primary' : 'lw-btn-outline'} pt-btn-block`}>
            {prev ? `${t('trader.reviseProposal')}, v${prev.version + 1}` : t('trader.sendProposal')}
          </button>
          <button type="button" className="tr-qb-decline" onClick={() => setDeclineOpen(true)}>
            {t('trader.declineLead')}
          </button>
        </div>
      </form>
      <Dialog
        open={declineOpen}
        onClose={() => setDeclineOpen(false)}
        title="Decline this lead?"
        description={`${job.customer} will be told you cannot take it and can ask another trader.`}
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setDeclineOpen(false)}>
              {t('action.cancel')}
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => {
                declineLead(job.id, reason.trim());
                setDeclineOpen(false);
              }}
            >
              {t('trader.declineLead')}
            </button>
          </>
        }
      >
        <Field label="Reason for the customer" optional htmlFor={`dl-${job.id}`}>
          {(a) => (
            <select {...a} className="lw-select" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">No reason given</option>
              <option>fully booked this week</option>
              <option>outside my service area</option>
              <option>not a job I carry out</option>
            </select>
          )}
        </Field>
      </Dialog>
    </>
  );
}

function CompleteJob({ job }) {
  const { t } = useTranslation();
  const { completeAndInvoice } = useMarketplace();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  return (
    <>
      <dl className="pt-dl">
        <dt>Arrival</dt>
        <dd>{job.proposal.arrival}</dd>
        <dt>Address</dt>
        <dd>
          {job.address}, {job.postcode}
        </dd>
        <dt>Locked total</dt>
        <dd className="pt-num">{formatGBP(job.proposal.total)}</dd>
      </dl>
      <div className="pt-stack" style={{ marginTop: 'var(--space-md)', gap: 'var(--space-xs)' }}>
        <button type="button" className="lw-btn lw-btn-primary pt-btn-block" onClick={() => setOpen(true)}>
          {t('trader.completeInvoice')}
        </button>
        <DisputeButton job={job} />
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Mark the job complete"
        description="A Klarna invoice for the locked amount goes to the customer straight away."
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setOpen(false)}>
              {t('action.cancel')}
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => {
                const res = completeAndInvoice(job.id, { completionNote: note });
                if (res.ok) setOpen(false);
              }}
            >
              Issue invoice, {formatGBP(job.proposal.total)}
            </button>
          </>
        }
      >
        <dl className="pt-dl" style={{ marginBottom: 'var(--space-md)' }}>
          <dt>Invoice amount</dt>
          <dd className="pt-num">{formatGBP(job.proposal.total)}</dd>
          <dt>Of which VAT</dt>
          <dd className="pt-num">{formatGBP(vatOf(job.proposal.total))}</dd>
          <dt>Payment terms</dt>
          <dd>14 days, through Klarna</dd>
        </dl>
        <Field label="Completion note to the customer" optional htmlFor={`cn-${job.id}`} help="What you did, any certificates issued, aftercare.">
          {(a) => <textarea {...a} className="lw-textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
      </Dialog>
    </>
  );
}

function DisputeButton({ job }) {
  const { t } = useTranslation();
  const { raiseDispute } = useMarketplace();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  if (job.dispute?.status === 'open') return null;
  return (
    <>
      <button type="button" className="lw-btn pt-btn-ghost" onClick={() => setOpen(true)}>
        {t('trader.raiseDispute')}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Raise a dispute"
        description="Our team reviews the full conversation and payment record, then contacts both sides within 48 hours."
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setOpen(false)}>
              {t('action.cancel')}
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => {
                const res = raiseDispute.silent(job.id, reason);
                if (res.ok) {
                  setOpen(false);
                  setReason('');
                } else setError(res.error);
              }}
            >
              {t('trader.raiseDispute')}
            </button>
          </>
        }
      >
        <Field label="What went wrong?" error={error} htmlFor={`dsp-${job.id}`}>
          {(a) => (
            <textarea
              {...a}
              className="lw-textarea"
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
            />
          )}
        </Field>
      </Dialog>
    </>
  );
}

function AssignPanel({ job }) {
  const { myTrader, currentUser, assignJob } = useMarketplace();
  const team = useTeam();
  if (!isCompany(myTrader)) return null;
  const assignee = team.find((m) => m.id === job.assignedTo);
  if (!hasTraderPermission(currentUser, 'assign')) {
    return (
      <Panel title="Assigned to">
        <p style={{ margin: 0 }}>{job.assignedTo === currentUser.id ? 'You' : assignee?.name || 'Unassigned'}</p>
      </Panel>
    );
  }
  const closed = CLOSED_STAGES.includes(job.stage);
  return (
    <Panel title="Assigned to" description={closed ? undefined : 'The assigned seat sees this job, its chat and its quotes, and receives notifications.'}>
      <label htmlFor={`assign-${job.id}`} className="visually-hidden">Assign this job</label>
      <select id={`assign-${job.id}`} className="lw-select" value={job.assignedTo || ''} disabled={closed} onChange={(e) => assignJob(job.id, e.target.value || null)}>
        <option value="">Unassigned</option>
        {team.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name} ({TEAM_ROLES[teamRoleOf(m)]}){m.id === currentUser.id ? ' — you' : ''}
          </option>
        ))}
      </select>
    </Panel>
  );
}
