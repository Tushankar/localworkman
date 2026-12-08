import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTeam } from './common';
import { hasTraderPermission, isCompany, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { AlertIcon, DownloadIcon, ReceiptIcon } from '../../components/Icons';
import '../../styles/trader-room.css';
import { ARRIVAL_WINDOWS, CLOSED_STAGES, JOB_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadInvoicePDF, downloadJobDossierPDF } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS, vatOf } from '../../utils/formatters';
import { fmtDate, fmtDateTime } from '../../utils/time';
import { ChatThread, Composer } from '../../portal/job/ChatThread';
import { Badge, Banner, Dialog, ErrorState, Field, MoneyInput, Panel, Skeleton, StageBadge, useLoad } from '../../portal/ui';
import { PayoutBadge } from '../../portal/badges';

const PICK = '__pick__';
const BOOKED = ['SCHEDULED', 'WORK COMPLETED', 'PAID & CLOSED'];

const isEmergency = (urgency) => /^emergency/i.test(urgency || '');
const isUrgentToday = (urgency) => /^urgent/i.test(urgency || '');
const photoSrc = (p) => (typeof p === 'string' ? p : p?.url || p?.dataUrl);

const composeArrival = (date, time) => {
  if (!date) return '';
  const d = new Date(`${date}T${time || '09:00'}`);
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day}, ${time || '09:00'}`;
};

export default function TraderJobRoom() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { myJobs, canManageBusiness, respondToCounter, rawState } = useMarketplace();
  const job = myJobs.find((j) => j.id === id);
  const loading = useLoad(`job-${id}`);
  // Desktop: the page fills the height under the top bar (pure CSS flex, see trader-room.css),
  // so the chat and the side column each scroll inside and the page itself never scrolls.
  // Opening this page from a scrolled page starts it at the top.
  const pageRef = useRef(null);
  useLayoutEffect(() => {
    pageRef.current?.closest('.pt-body')?.scrollTo(0, 0);
  }, [loading, job?.id]);

  if (loading) {
    return (
      <div className="tp tj-page" ref={pageRef} aria-busy="true">
        <div className="tj-head">
          <Skeleton width="45%" height={28} />
          <Skeleton width="35%" />
          <Skeleton height={20} />
        </div>
        <div className="tj-room">
          <Skeleton height={420} style={{ borderRadius: 'var(--radius-card)' }} />
          <Skeleton height={420} style={{ borderRadius: 'var(--radius-card)' }} />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="tp" ref={pageRef}>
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
      </div>
    );
  }

  const closed = CLOSED_STAGES.includes(job.stage);
  const offPath = closed && job.stage !== 'PAID & CLOSED';
  const stageIdx = JOB_STAGES.indexOf(job.stage);
  const listLabel = canManageBusiness ? t('nav.leads') : t('nav.myJobs');
  const contactOpen = BOOKED.includes(job.stage) && rawState.settings?.moderation?.allowContactAfterBooking;
  const urgencyTone = isEmergency(job.urgency) ? ' pt-badge--danger' : isUrgentToday(job.urgency) ? ' pt-badge--warn' : '';

  return (
    <div className="tp tj-page" ref={pageRef}>
      <div className="tj-head">
        <div className="tj-ph">
          <div className="tj-ph-t">
            <nav className="pt-crumbs tj-crumbs" aria-label="Breadcrumb">
              <Link to="/trader/leads">{listLabel}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{job.id}</span>
            </nav>
            <div className="tu-row tj-title">
              <h1 title={job.title}>{job.title}</h1>
              {job.urgency && <span className={`pt-badge${urgencyTone}`}>{job.urgency}</span>}
              {offPath && <StageBadge stage={job.stage} />}
            </div>
            <p className="tu-muted">
              {job.customer}, {job.postcode}
              {job.distance ? ` (${job.distance})` : ''}. Requested {fmtDateTime(job.createdAt)}.
            </p>
          </div>
          <div className="pt-actions">
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadJobDossierPDF(job)}>
              <DownloadIcon size={16} /> {t('trader.dossier')}
            </button>
          </div>
        </div>
        {!offPath && (
          <ol className="tu-steps" aria-label="Job stage">
            {JOB_STAGES.map((s, i) => (
              <li key={s} className={i < stageIdx ? 'is-done' : i === stageIdx ? 'is-now' : ''} aria-current={i === stageIdx ? 'step' : undefined}>
                {t(`stage.${s}`, s)}
              </li>
            ))}
          </ol>
        )}
      </div>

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

      <div className="tj-room">
        <section className="pt-panel tu-chat tj-chat" aria-label={`Conversation with ${job.customer}`}>
          <div className="pt-panel-head">
            <div className="tj-chat-t">
              <h2>Conversation</h2>
              <span className="tu-small tu-faint">{contactOpen ? 'Moderated. Booked, so contact details can be shared.' : 'Moderated. Contact details unlock once booked.'}</span>
            </div>
            <Link to={`/trader/messages/${job.id}`} className="tu-link tu-small tu-nowrap">
              {t('trader.openInMessages')}
            </Link>
          </div>
          {/* Counter-offers are answered in the side column, so the card in the thread carries no buttons */}
          <ChatThread job={job} viewer="trader" variant="trader" />
          <Composer
            job={job}
            viewer="trader"
            variant="trader"
            sendTone="secondary"
            disabled={closed && job.stage !== 'PAID & CLOSED'}
            disabledReason={`This job is ${job.stage.toLowerCase()}. The conversation is read-only.`}
          />
        </section>

        <div className="tu-stack tj-aside">
          <ActionPanel job={job} onAnswer={respondToCounter} />
          <AssignPanel job={job} />
          <Panel title="Job details">
            <div className="tj-body">
              <dl className="tu-dl is-light">
                <dt>Customer</dt>
                <dd>{job.customer}</dd>
                <dt>Address</dt>
                <dd>{BOOKED.includes(job.stage) ? `${job.address}, ${job.postcode}` : `${job.postcode} (full address after booking)`}</dd>
                <dt>Category</dt>
                <dd>{job.category}</dd>
                <dt>Urgency</dt>
                <dd>{job.urgency}</dd>
                <dt>Preferred</dt>
                <dd>{job.preferredWindow}</dd>
                <dt>Distance</dt>
                <dd>{job.distance}</dd>
              </dl>
              {job.description && <p className="tu-muted tu-pre">{job.description}</p>}
              {job.photos?.length > 0 && (
                <div className="tj-photos">
                  {job.photos.map((p, i) => (
                    <a key={i} href={photoSrc(p)} target="_blank" rel="noreferrer" className="tj-photo" aria-label={`Open customer photo ${i + 1}`}>
                      <img src={photoSrc(p)} alt="" width="120" height="90" loading="lazy" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </Panel>
          <Panel title="Timeline" flush>
            {(job.timeline || []).length === 0 ? (
              <p className="tu-small tu-faint tj-pad">Nothing yet.</p>
            ) : (
              <ul className="tu-list">
                {[...job.timeline].reverse().map((e, i) => (
                  <li key={`${e.at}-${i}`}>
                    <span>{e.text.replace(/ [—–] /g, ', ')}</span>
                    <time dateTime={e.at} className="tu-faint tu-small tu-nowrap tu-num">
                      {fmtDateTime(e.at)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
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
      <Panel title="Booked" actions={<StageBadge stage={job.stage} />}>
        <CompleteJob job={job} />
      </Panel>
    );
  }

  if (job.stage === 'WORK COMPLETED') {
    return (
      <Panel title={`Invoice ${job.invoice?.number || ''}`.trim()} actions={<Badge tone="warn">Awaiting payment</Badge>}>
        <div className="tj-body">
          <dl className="tu-dl is-light">
            <dt>Amount</dt>
            <dd className="tu-strong tu-num">{formatGBP(job.invoice?.amount)}</dd>
            <dt>Issued</dt>
            <dd>{fmtDate(job.invoice?.issuedAt)}</dd>
            <dt>Due</dt>
            <dd>{fmtDate(job.invoice?.dueAt)}</dd>
          </dl>
          <div className="tj-actions">
            <button type="button" className="lw-btn lw-btn-outline tu-btn-block" onClick={() => downloadInvoicePDF(job, myTrader, rawState.settings.vatRate)}>
              <ReceiptIcon size={16} /> {t('trader.downloadInvoice')}
            </button>
            <DisputeButton job={job} />
          </div>
          <p className="tu-small tu-faint">Sent to the customer to pay with Klarna. You are paid out once they pay.</p>
        </div>
      </Panel>
    );
  }

  if (job.stage === 'PAID & CLOSED') {
    const ps = job.klarna?.payoutStatus;
    return (
      <Panel title="Paid" actions={<StageBadge stage={job.stage} />}>
        <div className="tj-body">
          <dl className="tu-dl is-light">
            <dt>Invoice</dt>
            <dd>{job.invoice?.number}</dd>
            <dt>Amount</dt>
            <dd className="tu-strong tu-num">{formatGBP(job.invoice?.amount)}</dd>
            {job.klarna?.refundedAmount > 0 && (
              <>
                <dt>Refunded</dt>
                <dd className="tu-num">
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
            <dd>
              {!job.review ? (
                'Not yet reviewed'
              ) : ['PENDING_MEDIATION', 'REVISION_ALLOWED'].includes(job.review.status) ? (
                <span className="tu-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  {job.review.rating} of 5, held for mediation
                  {job.review.disputeId && (
                    <Link className="tu-link" to={`/trader/mediation/${job.review.disputeId}`}>
                      Open room {job.review.disputeId}
                    </Link>
                  )}
                </span>
              ) : job.review.status === 'removed' ? (
                'Removed after mediation'
              ) : (
                `${job.review.rating} of 5${job.review.revised ? ', revised after mediation' : ''}`
              )}
            </dd>
          </dl>
          <div className="tj-actions">
            <button type="button" className="lw-btn lw-btn-outline tu-btn-block" onClick={() => downloadInvoicePDF(job, myTrader, rawState.settings.vatRate)}>
              <ReceiptIcon size={16} /> {t('trader.downloadInvoice')}
            </button>
            <DisputeButton job={job} />
          </div>
          <p className="tu-small tu-faint">Settled via Klarna ({KLARNA_LABELS[job.klarna?.option] || 'Klarna'}).</p>
        </div>
      </Panel>
    );
  }

  return (
    <Panel title={job.stage === 'DECLINED' ? 'You declined this lead' : 'The customer cancelled this job'} actions={<StageBadge stage={job.stage} />}>
      <p className="tu-muted">Nothing more to do here. The conversation stays on record for 6 years for HMRC.</p>
    </Panel>
  );
}

/**
 * The negotiation in one place: what you quoted, what the customer offered, the gap,
 * and the answer. A revised quote sits behind a disclosure once a quote exists, so the
 * decision stays near the top of the column.
 */
function DealPanel({ job, onAnswer }) {
  const { t } = useTranslation();
  const p = job.proposal;
  const countered = p?.status === 'COUNTERED' && p.counter;
  const declined = p?.status === 'DECLINED';
  const [revising, setRevising] = useState(false);
  const formId = useId();

  if (!p) {
    return (
      <Panel title={t('trader.quoteBuilder')} actions={<span className="tu-small tu-faint">Fixed total, inc. VAT</span>}>
        <QuoteBuilder job={job} primary />
      </Panel>
    );
  }

  const gap = countered ? Math.round((p.total - p.counter.amount) * 100) / 100 : 0;
  const gapPct = countered && p.total ? Math.round((Math.abs(gap) / p.total) * 100) : 0;

  const disclosure = (
    <>
      <button type="button" className="tj-disclosure" aria-expanded={revising} aria-controls={formId} onClick={() => setRevising((v) => !v)}>
        {countered ? 'Or send a revised quote' : `Revise the quote, v${p.version + 1}`}
      </button>
      <div id={formId} className="tj-revise" hidden={!revising}>
        <QuoteBuilder job={job} primary={!countered} />
      </div>
    </>
  );

  if (countered) {
    return (
      <Panel title="Counter-offer to answer" actions={<StageBadge stage={job.stage} />}>
        <div className="tj-body">
          <dl className="tu-dl">
            <dt>Your quote, v{p.version}</dt>
            <dd>{formatGBP(p.total)}</dd>
            <dt>Customer offers</dt>
            <dd>{formatGBP(p.counter.amount)}</dd>
            <dt>Difference</dt>
            <dd className={gap > 0 ? 'tu-danger' : ''}>
              {gap > 0 ? '−' : '+'}
              {formatGBP(Math.abs(gap))} ({gapPct}%)
            </dd>
          </dl>
          {p.counter.note && (
            <figure className="tj-note">
              <blockquote>{p.counter.note}</blockquote>
              <figcaption className="tu-small tu-faint">{job.customer}</figcaption>
            </figure>
          )}
          <div className="tj-actions">
            <button type="button" className="lw-btn lw-btn-primary tu-btn-block" onClick={() => onAnswer(job.id, true)}>
              {t('trader.acceptCounter')}, {formatGBP(p.counter.amount)}
            </button>
            <button type="button" className="lw-btn lw-btn-outline tu-btn-block" onClick={() => onAnswer(job.id, false)}>
              {t('trader.declineCounter')}
            </button>
          </div>
          {disclosure}
        </div>
      </Panel>
    );
  }

  return (
    <Panel
      title={declined ? `Quote v${p.version} declined` : `Quote v${p.version} sent`}
      actions={declined ? <Badge>Declined</Badge> : <Badge tone="info">With customer</Badge>}
    >
      <div className="tj-body">
        <dl className="tu-dl is-light">
          <dt>Your quote</dt>
          <dd className="tu-strong tu-num">{formatGBP(p.total)}</dd>
          <dt>Arrival</dt>
          <dd>{p.arrival}</dd>
        </dl>
        <p className="tu-small tu-faint">
          {declined ? 'The customer declined this quote. Send a revised one, or decline the lead.' : 'Waiting for the customer to accept, counter or decline.'}
        </p>
        {disclosure}
      </div>
    </Panel>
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
  const vat = vatOf(total);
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
      <form className="tu-form tj-qb" onSubmit={submit} noValidate>
        <div className="tu-form-2">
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
          <div className="tu-form-2">
            <Field label="Date" htmlFor={`qb-date-${job.id}`}>
              {(a) => <input {...a} type="date" className="lw-input" min={today} value={date} onChange={(e) => setDate(e.target.value)} />}
            </Field>
            <Field label="Time" htmlFor={`qb-time-${job.id}`}>
              {(a) => <input {...a} type="time" className="lw-input" step="900" value={time} onChange={(e) => setTime(e.target.value)} />}
            </Field>
          </div>
        )}
        <Field label={t('trader.notes')} optional htmlFor={`qb-notes-${job.id}`} help="What is included. Contact details are removed.">
          {(a) => <textarea {...a} className="lw-textarea" rows={3} placeholder="Parts, certificates, what is not included" value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
        <div className="tu-totals" aria-live="polite">
          <div>
            <span>Labour and parts, before VAT</span>
            <span>{formatGBP(total - vat)}</span>
          </div>
          <div>
            <span>VAT at 20%</span>
            <span>{formatGBP(vat)}</span>
          </div>
          <div className="tu-grand">
            <span>Customer pays</span>
            <span>{formatGBP(total)}</span>
          </div>
        </div>
        {anomaly && (
          <p className="tj-flag" role="status">
            <AlertIcon size={14} /> This is more than {pct}% above your last quote of {formatGBP(prev.total)}. It will be flagged for review.
          </p>
        )}
        {error && (
          <p className="pt-help is-error" role="alert">
            {error}
          </p>
        )}
        <div className="tj-actions">
          <button type="submit" className={`lw-btn ${primary ? 'lw-btn-primary' : 'lw-btn-outline'} tu-btn-block`}>
            {prev ? `${t('trader.reviseProposal')}, v${prev.version + 1}` : t('trader.sendProposal')}
          </button>
          <button type="button" className="lw-btn tu-btn-quiet tu-btn-block" onClick={() => setDeclineOpen(true)}>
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
      <div className="tj-body">
        <dl className="tu-dl is-light">
          <dt>Arrival</dt>
          <dd>{job.proposal.arrival}</dd>
          <dt>Address</dt>
          <dd>
            {job.address}, {job.postcode}
          </dd>
          <dt>Locked total</dt>
          <dd className="tu-strong tu-num">{formatGBP(job.proposal.total)}</dd>
        </dl>
        <div className="tj-actions">
          <button type="button" className="lw-btn lw-btn-primary tu-btn-block tj-wrap" onClick={() => setOpen(true)}>
            {t('trader.completeInvoice')}
          </button>
          <DisputeButton job={job} />
        </div>
        <p className="tu-small tu-faint">The customer pays through Klarna on 14-day terms. You are paid out once they pay.</p>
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
      <button type="button" className="lw-btn tu-btn-quiet tu-btn-block" onClick={() => setOpen(true)}>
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
  const labelId = useId();
  if (!isCompany(myTrader)) return null;
  const assignee = team.find((m) => m.id === job.assignedTo);
  if (!hasTraderPermission(currentUser, 'assign')) {
    return (
      <section className="pt-panel" aria-labelledby={labelId}>
        <div className="pt-panel-body tj-assign">
          <span className="tj-lbl" id={labelId}>
            Assigned to
          </span>
          <p>{job.assignedTo === currentUser.id ? 'You' : assignee?.name || 'Unassigned'}</p>
        </div>
      </section>
    );
  }
  const closed = CLOSED_STAGES.includes(job.stage);
  return (
    <section className="pt-panel" aria-labelledby={labelId}>
      <div className="pt-panel-body tj-assign">
        <label className="tj-lbl" id={labelId} htmlFor={`assign-${job.id}`}>
          Assigned to
        </label>
        <select
          id={`assign-${job.id}`}
          className="lw-select"
          value={job.assignedTo || ''}
          disabled={closed}
          aria-describedby={closed ? undefined : `assign-help-${job.id}`}
          onChange={(e) => assignJob(job.id, e.target.value || null)}
        >
          <option value="">Unassigned</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({TEAM_ROLES[teamRoleOf(m)]}{m.id === currentUser.id ? ', you' : ''})
            </option>
          ))}
        </select>
        {!closed && (
          <p id={`assign-help-${job.id}`} className="tu-small tu-faint">
            The assigned seat sees this job, its chat and its quotes, and gets the notifications.
          </p>
        )}
      </div>
    </section>
  );
}
