import { useMemo, useState } from 'react';
import { isCompany, useTeam } from './common';
import { hasTraderPermission, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { AlertIcon, ChatIcon, DownloadIcon, ReceiptIcon } from '../../components/Icons';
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
  PageHead,
  Panel,
  Skeleton,
  StageBadge,
  StageProgress,
  Timeline,
  useLoad,
} from '../../portal/ui';

const PAYOUT_TONE = { processing: 'warn', paid_out: 'ok', reversed: 'danger' };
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

  if (loading) {
    return (
      <>
        <Skeleton width="40%" height={28} style={{ marginBottom: 'var(--space-lg)' }} />
        <div className="pt-room">
          <Skeleton height={520} />
          <Skeleton height={420} />
        </div>
      </>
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
  const counterActions = (
    <>
      <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" onClick={() => respondToCounter(job.id, true)}>
        {t('trader.acceptCounter')}, {formatGBP(job.proposal?.counter?.amount)}
      </button>
      <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => respondToCounter(job.id, false)}>
        {t('trader.declineCounter')}
      </button>
    </>
  );

  return (
    <>
      <PageHead
        crumbs={[{ label: canManageBusiness ? t('nav.leads') : t('nav.myJobs'), to: '/trader/leads' }, { label: job.id }]}
        title={job.title}
        description={`${job.customer}, ${job.postcode}. Requested ${fmtDateTime(job.createdAt)}.`}
        actions={
          <>
            <Link to={`/trader/messages/${job.id}`} className="lw-btn lw-btn-outline">
              <ChatIcon size={16} /> {t('trader.openInMessages')}
            </Link>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadJobDossierPDF(job)}>
              <DownloadIcon size={16} /> {t('trader.dossier')}
            </button>
          </>
        }
      />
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
      <div className="pt-progress-card">
        <StageProgress stage={job.stage} />
      </div>
      <div className="pt-room">
        <section className="pt-panel pt-chat" aria-label="Conversation with customer">
          <div className="pt-panel-head">
            <h2>Conversation</h2>
            <StageBadge stage={job.stage} />
          </div>
          <ChatThread job={job} viewer="trader" counterActions={counterActions} />
          <Composer job={job} disabled={closed && job.stage !== 'PAID & CLOSED'} disabledReason={`This job is ${job.stage.toLowerCase()}. The conversation is read-only.`} />
        </section>
        <div className="pt-stack">
          <ActionPanel job={job} />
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

function ActionPanel({ job }) {
  const { t } = useTranslation();
  const { myTrader, rawState } = useMarketplace();
  const p = job.proposal;

  if (job.stage === 'NEW INQUIRY' || job.stage === 'IN NEGOTIATION') {
    if (p?.status === 'COUNTERED') {
      return (
        <Panel title="Counter-offer to answer" description={`${job.customer} proposed ${formatGBP(p.counter.amount)} against your ${formatGBP(p.total)}. Answer on the card in the conversation, or send a revised quote below.`}>
          <QuoteBuilder job={job} compact />
        </Panel>
      );
    }
    return (
      <Panel
        title={p?.status === 'SENT' ? `Proposal v${p.version} sent` : t('trader.quoteBuilder')}
        description={p?.status === 'SENT' ? 'Waiting for the customer to accept, counter or decline. You can still send a revised version.' : 'A binding fixed price. The customer locks it with one click.'}
      >
        <QuoteBuilder job={job} />
      </Panel>
    );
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
            <Badge tone={PAYOUT_TONE[ps] || 'neutral'}>{t(`trader.payout.${ps}`, ps || 'None')}</Badge>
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

function QuoteBuilder({ job, compact = false }) {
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
      <form className="pt-form" onSubmit={submit} noValidate style={{ gap: 'var(--space-sm)' }}>
        <div className="pt-form-row">
          <Field label={t('trader.labour')} htmlFor={`qb-base-${job.id}`}>
            {(a) => <MoneyInput {...a} value={base} onChange={setBase} />}
          </Field>
          <Field label={t('trader.parts')} htmlFor={`qb-parts-${job.id}`}>
            {(a) => <MoneyInput {...a} value={parts} onChange={setParts} />}
          </Field>
        </div>
        <Field label={t('trader.arrival')} htmlFor={`qb-win-${job.id}`} help={`Customer prefers: ${job.preferredWindow}`}>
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
          <div className="pt-form-row">
            <Field label="Date" htmlFor={`qb-date-${job.id}`}>
              {(a) => <input {...a} type="date" className="lw-input" min={today} value={date} onChange={(e) => setDate(e.target.value)} />}
            </Field>
            <Field label="Time" htmlFor={`qb-time-${job.id}`}>
              {(a) => <input {...a} type="time" className="lw-input" step="900" value={time} onChange={(e) => setTime(e.target.value)} />}
            </Field>
          </div>
        )}
        <Field label={t('trader.notes')} optional htmlFor={`qb-notes-${job.id}`} help="What is included. Contact details are removed by moderation.">
          {(a) => <textarea {...a} className="lw-textarea" rows={compact ? 2 : 3} value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
        <div className="tr-quote-total" aria-live="polite">
          <dl className="pt-proposal-lines">
            <dt>Of which VAT at 20%</dt>
            <dd>{formatGBP(vatOf(total))}</dd>
          </dl>
          <div className="pt-proposal-total">
            <span className="pt-muted">Fixed total, inc. VAT</span>
            <strong>{formatGBP(total)}</strong>
          </div>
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
        <button type="submit" className={`lw-btn ${compact ? 'lw-btn-outline' : 'lw-btn-primary'} pt-btn-block`}>
          {prev ?`${t('trader.reviseProposal')}, v${prev.version + 1}` : t('trader.sendProposal')}
        </button>
        <button type="button" className="lw-btn pt-btn-ghost" onClick={() => setDeclineOpen(true)}>
          {t('trader.declineLead')}
        </button>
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
