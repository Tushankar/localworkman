import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertIcon, CheckIcon, DownloadIcon, LockIcon, ReceiptIcon, ScaleIcon, StarFilledIcon } from '../../components/Icons';
import { CLOSED_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ChatThread, Composer } from '../../portal/job/ChatThread';
import { Banner, Dialog, ErrorState, Field, MoneyInput, Panel, Skeleton, StageBadge, StageProgress, Stars, Timeline, useLoad } from '../../portal/ui';
import { downloadCSV, downloadInvoicePDF, downloadJobDossierPDF, JOB_CSV_COLUMNS } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS } from '../../utils/formatters';
import { fmtDate, fmtDateTime } from '../../utils/time';
import AccountTypeBadge from './AccountTypeBadge';
import KlarnaCheckout from './KlarnaCheckout';

// ---------- dialogs ----------

function AcceptDialog({ job, open, onClose }) {
  const { t } = useTranslation();
  const { acceptQuote } = useMarketplace();
  const [error, setError] = useState('');
  const p = job.proposal;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Accept and lock ${formatGBP(p?.total)}?`}
      description="This becomes a binding booking for both of you."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button
            type="button"
            className="lw-btn lw-btn-primary"
            onClick={() => {
              const res = acceptQuote.silent(job.id);
              if (res.ok) onClose();
              else setError(res.error);
            }}
          >
            <LockIcon size={16} /> {t('chat.acceptLock')}
          </button>
        </>
      }
    >
      <dl className="pt-dl">
        <dt>Fixed total, inc. VAT</dt>
        <dd className="pt-num">{formatGBP(p?.total)}</dd>
        <dt>Arrival</dt>
        <dd>{p?.arrival}</dd>
        <dt>Trader</dt>
        <dd>{job.traderName}</dd>
      </dl>
      <p className="pt-muted pt-small" style={{ marginBottom: 0 }}>
        The price cannot change without your agreement. You pay with Klarna only after the work is done. Contact details are shared once the booking is locked.
      </p>
      {error && <p className="pt-help is-error" role="alert">{error}</p>}
    </Dialog>
  );
}

function CounterDialog({ job, open, onClose }) {
  const { t } = useTranslation();
  const { counterOffer } = useMarketplace();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const total = job.proposal?.total || 0;

  useEffect(() => {
    if (open) {
      setAmount('');
      setNote('');
      setError('');
    }
  }, [open]);

  const submit = (e) => {
    e.preventDefault();
    const n = Number(amount);
    if (!n || n <= 0) return setError('Enter the total you would like to pay, in pounds.');
    if (n >= total) return setError(`Your offer needs to be below the quoted ${formatGBP(total)}.`);
    const res = counterOffer.silent(job.id, { amount: n, note });
    if (res.ok) onClose();
    else setError(res.error);
    return undefined;
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('chat.counter')}
      description={`${job.traderName} quoted ${formatGBP(total)}. They can accept, or keep their price.`}
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button type="submit" form="cu-counter" className="lw-btn lw-btn-primary">
            {t('customer.sendCounter')}
          </button>
        </>
      }
    >
      <form id="cu-counter" className="pt-form" onSubmit={submit} noValidate>
        <Field label="Your offer, inc. VAT" error={error} htmlFor="cu-counter-amount">
          {(a) => <MoneyInput {...a} id="cu-counter-amount" value={amount} onChange={setAmount} max={total} aria-required="true" />}
        </Field>
        <Field label="Note to the trader" optional htmlFor="cu-counter-note" help="Keep contact details out: the chat is moderated until booking.">
          {(a) => <textarea {...a} id="cu-counter-note" className="lw-textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
      </form>
    </Dialog>
  );
}

function ConfirmDialog({ open, onClose, title, description, confirmLabel, onConfirm, danger, children, error }) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button type="button" className={`lw-btn ${danger ? 'pt-btn-danger' : 'lw-btn-primary'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      {children}
      {error && <p className="pt-help is-error" role="alert">{error}</p>}
    </Dialog>
  );
}

function ReasonDialog({ open, onClose, title, description, label, confirmLabel, minLength = 0, onSubmit, danger, help }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) {
      setText('');
      setError('');
    }
  }, [open]);
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      danger={danger}
      onConfirm={() => {
        if (text.trim().length < minLength) {
          setError(`Add a little more detail (at least ${minLength} characters).`);
          document.getElementById('cu-reason')?.focus();
          return;
        }
        const res = onSubmit(text.trim());
        if (res?.ok) onClose();
        else setError(res?.error || '');
      }}
    >
      <Field label={label} help={help} htmlFor="cu-reason" optional={minLength === 0}>
        {(a) => <textarea {...a} id="cu-reason" className="lw-textarea" rows={4} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={error ? 'true' : undefined} />}
      </Field>
      {error && <p className="pt-help is-error" role="alert" style={{ marginTop: 0 }}>{error}</p>}
    </ConfirmDialog>
  );
}

// ---------- review ----------

function ReviewPanel({ job, trader }) {
  const { t } = useTranslation();
  const { submitReview } = useMarketplace();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const reply = trader?.reviewReplies?.[job.id];

  if (job.review) {
    return (
      <Panel title="Your verified review" id="review">
        <div className="pt-stack" style={{ gap: 'var(--space-xs)' }}>
          <div className="pt-row">
            <Stars value={job.review.rating} />
            <span className="pt-muted pt-small">{fmtDate(job.review.at)}</span>
          </div>
          <p style={{ margin: 0 }}>{job.review.text}</p>
          {reply && (
            <div className="cu-reply">
              <span className="pt-strong">Reply from {job.traderName}</span>
              <p style={{ margin: 0 }}>{reply.text}</p>
            </div>
          )}
        </div>
      </Panel>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    if (!rating) return setError('Choose a star rating from 1 to 5.');
    if (text.trim().length < 10) return setError('Write a sentence or two about the work.');
    const res = submitReview.silent(job.id, { rating, text });
    if (!res.ok) setError(res.error);
    return undefined;
  };

  return (
    <Panel title={t('customer.leaveReview')} description="Only customers who paid through Local Workman can review." id="review">
      <form className="pt-form" onSubmit={submit} noValidate>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="pt-label" style={{ marginBottom: 6 }}>Rating</legend>
          <div className="pt-rate">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={n <= rating} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)}>
                <StarFilledIcon size={18} />
              </button>
            ))}
          </div>
        </fieldset>
        <Field label="Your review" error={error} htmlFor="cu-review">
          {(a) => <textarea {...a} id="cu-review" className="lw-textarea" rows={4} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <button type="submit" className="lw-btn lw-btn-primary" style={{ alignSelf: 'flex-start' }}>
          {t('customer.submitReview')}
        </button>
      </form>
    </Panel>
  );
}

// ---------- page ----------

export default function CustomerJobRoom() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { rawState, currentUser, declineQuote, cancelJob, raiseDispute } = useMarketplace();
  const loading = useLoad(id);
  const job = useMemo(() => rawState.jobs.find((j) => j.id === id && j.customerId === currentUser.id), [rawState.jobs, id, currentUser.id]);
  const trader = job ? rawState.traders.find((tr) => tr.id === job.traderId) : null;
  const engineer = job?.assignedTo ? rawState.users.find((u) => u.id === job.assignedTo) : null;
  const [dialog, setDialog] = useState(null);
  const payOpen = params.get('pay') === '1';
  const closePay = () =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.delete('pay');
        return n;
      },
      { replace: true }
    );
  // Keep the checkout open through its success screen, after the invoice flips to PAID
  const dueNow = job?.stage === 'WORK COMPLETED' && job?.invoice?.status === 'DUE';
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    if (payOpen && dueNow) setPaying(true);
    if (!payOpen) setPaying(false);
  }, [payOpen, dueNow]);
  const openPay = () =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.set('pay', '1');
        return n;
      },
      { replace: true }
    );

  if (loading) {
    return (
      <div aria-busy="true">
        <Skeleton width="40%" height={28} />
        <div style={{ height: 12 }} />
        <Skeleton width="60%" />
        <div className="pt-room" style={{ marginTop: 'var(--space-lg)' }}>
          <Skeleton height={480} style={{ borderRadius: 'var(--radius-card)' }} />
          <Skeleton height={320} style={{ borderRadius: 'var(--radius-card)' }} />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="pt-panel">
        <ErrorState title="We could not find this job" text={`There is no job ${id} on your account. It may belong to another account.`} />
        <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 'var(--space-xl)' }}>
          <Link to="/customer/jobs" className="lw-btn lw-btn-outline">
            Back to my jobs
          </Link>
        </div>
      </div>
    );
  }

  const p = job.proposal;
  const isOpen = job.stage === 'NEW INQUIRY' || job.stage === 'IN NEGOTIATION';
  const canCancel = !['WORK COMPLETED', ...CLOSED_STAGES].includes(job.stage);
  const canDispute = ['SCHEDULED', 'WORK COMPLETED', 'PAID & CLOSED'].includes(job.stage) && job.dispute?.status !== 'open';
  const ended = job.stage === 'CANCELLED' || job.stage === 'DECLINED';
  const invoiceDue = job.stage === 'WORK COMPLETED' && job.invoice?.status === 'DUE';

  const proposalActions =
    p?.status === 'SENT' && isOpen ? (
      <>
        <button type="button" className="lw-btn lw-btn-primary" onClick={() => setDialog('accept')}>
          <LockIcon size={16} /> {t('chat.acceptLock')}
        </button>
        <button type="button" className="lw-btn lw-btn-outline" onClick={() => setDialog('counter')}>
          {t('chat.counter')}
        </button>
        <button type="button" className="lw-btn pt-btn-ghost" onClick={() => setDialog('decline')}>
          {t('chat.decline')}
        </button>
      </>
    ) : null;

  return (
    <>
      <nav className="pt-crumbs" aria-label="Breadcrumb" style={{ marginBottom: 'var(--space-sm)' }}>
        <Link to="/customer/jobs">{t('customer.jobsTitle')}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{job.id}</span>
      </nav>
      <header className="cu-room-head">
        <div className="cu-room-title">
          <h1>{job.title}</h1>
          <div className="pt-row pt-muted">
            <StageBadge stage={job.stage} />
            <span>
              with{' '}
              <Link to={`/trader-profile?id=${job.traderId}`} className="pt-link">
                {job.traderName}
              </Link>
            </span>
            <span>Requested {fmtDate(job.createdAt)}</span>
          </div>
        </div>
        <div className="pt-actions">
          <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadJobDossierPDF(job)}>
            <DownloadIcon size={16} /> {t('customer.downloadDossier')}
          </button>
        </div>
      </header>
      <div className="cu-progress">
        <StageProgress stage={job.stage} />
      </div>

      {job.stage === 'NEW INQUIRY' && <Banner title={`Waiting for a quote from ${job.traderName}`}>They usually reply within {trader?.avgReplyMins || 30} minutes. You will get a notification when the quote lands.</Banner>}
      {job.stage === 'DECLINED' && (
        <Banner tone="warn" title={`${job.traderName} cannot take this job`} actions={<Link to={`/request-quote`} className="lw-btn lw-btn-outline lw-btn-sm">Ask another trader</Link>}>
          Your request is closed. Send it to another verified trader in a couple of clicks.
        </Banner>
      )}
      {job.stage === 'CANCELLED' && <Banner tone="warn" title="You cancelled this job">The chat is read-only. The record stays available to download.</Banner>}
      {job.dispute && (
        <Banner tone={job.dispute.status === 'open' ? 'danger' : 'ok'} icon={ScaleIcon} title={job.dispute.status === 'open' ? `Dispute ${job.dispute.id} is open` : `Dispute ${job.dispute.id} resolved`}>
          {job.dispute.status === 'open' ? `${job.dispute.reason} Our team will reply within 48 hours.` : `${job.dispute.resolution}${!job.dispute.refund ? '' : job.klarna?.status === 'REFUNDED' ? ' A full Klarna refund was issued.' : ` A Klarna refund of ${formatGBP(job.dispute.refundAmount)} was issued.`}`}
        </Banner>
      )}

      <div className="pt-room">
        <section className="pt-panel pt-chat" aria-label="Negotiation chat">
          <div className="pt-panel-head">
            <div>
              <h2>Chat with {job.traderName}</h2>
              <p>Quotes arrive here as cards you can accept, counter or decline.</p>
            </div>
          </div>
          <ChatThread job={job} viewer="customer" proposalActions={proposalActions} />
          <Composer job={job} disabled={ended} disabledReason="This job is closed, so the chat is read-only." />
        </section>

        <div className="pt-stack">
          {invoiceDue && (
            <Panel title={`Invoice ${job.invoice.number}`} description={`Due ${fmtDate(job.invoice.dueAt)}, matches the locked quote.`}>
              <div className="pt-stack" style={{ gap: 'var(--space-sm)' }}>
                <div className="cu-pay-total pt-num">{formatGBP(job.invoice.amount)}</div>
                <button type="button" className="lw-btn lw-btn-primary pt-btn-block" onClick={openPay}>
                  <ReceiptIcon size={16} /> {t('customer.payKlarna')}
                </button>
                <span className="pt-muted pt-small">Pay now, in 30 days, or in 3 interest-free payments.</span>
              </div>
            </Panel>
          )}

          {job.invoice?.status === 'PAID' && (
            <Panel title="Receipt" description={job.klarna?.status === 'REFUNDED' ? 'Refunded after dispute.' : `Paid ${fmtDateTime(job.klarna?.paidAt)}${job.klarna?.refundedAmount ? `, ${formatGBP(job.klarna.refundedAmount)} refunded after dispute` : ''}.`}>
              <dl className="pt-dl">
                <dt>Invoice</dt>
                <dd>{job.invoice.number}</dd>
                <dt>Amount</dt>
                <dd className="pt-num">{formatGBP(job.invoice.amount)}</dd>
                <dt>Klarna option</dt>
                <dd>{KLARNA_LABELS[job.klarna?.option] || 'Klarna'}</dd>
                <dt>Reference</dt>
                <dd>{job.klarna?.ref}</dd>
              </dl>
              <button type="button" className="lw-btn lw-btn-outline pt-btn-block" style={{ marginTop: 'var(--space-md)' }} onClick={() => downloadInvoicePDF(job, trader, rawState.settings.vatRate)}>
                <DownloadIcon size={16} /> {t('customer.downloadInvoice')}
              </button>
            </Panel>
          )}

          {job.klarna?.status === 'PAID' && job.stage === 'PAID & CLOSED' && <ReviewPanel job={job} trader={trader} />}

          <Panel title={t('customer.jobDetails')}>
            <dl className="pt-dl">
              <dt>Trader</dt>
              <dd>
                <span className="pt-row">
                  <Link to={`/trader-profile?id=${job.traderId}`} className="pt-link">
                    {job.traderName}
                  </Link>
                  <AccountTypeBadge trader={trader} />
                </span>
              </dd>
              {engineer && (
                <>
                  <dt>{t('customer.engineer')}</dt>
                  <dd>{engineer.name}</dd>
                </>
              )}
              <dt>Trade</dt>
              <dd>{job.category}</dd>
              <dt>Address</dt>
              <dd>
                {job.address}
                {job.address && job.postcode ? ', ' : ''}
                {job.postcode}
              </dd>
              <dt>Urgency</dt>
              <dd>{job.urgency}</dd>
              <dt>Preferred arrival</dt>
              <dd>{job.preferredWindow}</dd>
              <dt>Agreed total</dt>
              <dd className="pt-num">{p?.status === 'LOCKED' ? formatGBP(p.total) : 'Not agreed yet'}</dd>
              {p?.status === 'LOCKED' && (
                <>
                  <dt>Booked arrival</dt>
                  <dd>{p.arrival}</dd>
                </>
              )}
            </dl>
            {job.photos?.length > 0 && (
              <div className="pt-thumbs" style={{ marginTop: 'var(--space-md)' }}>
                {job.photos.map((src, i) => (
                  <div className="pt-thumb" key={i}>
                    <img src={src} alt={`Job photo ${i + 1}`} width="88" height="88" />
                  </div>
                ))}
              </div>
            )}
            <p className="pt-muted pt-small" style={{ marginBottom: 0 }}>{job.description}</p>
          </Panel>

          <Panel title={t('customer.timeline')}>
            <Timeline items={(job.timeline || []).map((e) => ({ text: e.text.replace(/\s[—–]\s/g, ': '), at: e.at, when: fmtDateTime(e.at) }))} />
          </Panel>

          <Panel title="Options">
            <div className="pt-stack" style={{ gap: 'var(--space-xs)' }}>
              <button type="button" className="lw-btn lw-btn-outline pt-btn-block" onClick={() => downloadCSV([job], JOB_CSV_COLUMNS, `${job.id}.csv`)}>
                <DownloadIcon size={16} /> {t('action.exportCsv')}
              </button>
              {canDispute && (
                <button type="button" className="lw-btn lw-btn-outline pt-btn-block" onClick={() => setDialog('dispute')}>
                  <AlertIcon size={16} /> {t('customer.raiseDispute')}
                </button>
              )}
              {canCancel && (
                <button type="button" className="lw-btn pt-btn-danger pt-btn-block" onClick={() => setDialog('cancel')}>
                  {t('customer.cancelJob')}
                </button>
              )}
              {!canCancel && !canDispute && (
                <p className="pt-muted pt-small" style={{ margin: 0 }}>
                  <CheckIcon size={14} /> Nothing else to do on this job.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>

      {p && <AcceptDialog job={job} open={dialog === 'accept'} onClose={() => setDialog(null)} />}
      {p && <CounterDialog job={job} open={dialog === 'counter'} onClose={() => setDialog(null)} />}
      <ConfirmDialog
        open={dialog === 'decline'}
        onClose={() => setDialog(null)}
        title={`Decline quote v${p?.version}?`}
        description={`${job.traderName} can send a revised quote, or you can ask another trader.`}
        confirmLabel={t('chat.decline')}
        onConfirm={() => {
          const res = declineQuote(job.id);
          if (res.ok) setDialog(null);
        }}
      />
      <ReasonDialog
        open={dialog === 'cancel'}
        onClose={() => setDialog(null)}
        title="Cancel this job?"
        description={`${job.traderName} is told straight away. The chat becomes read-only.`}
        label="Reason for cancelling"
        confirmLabel={t('customer.cancelJob')}
        danger
        onSubmit={(reason) => cancelJob.silent(job.id, reason)}
      />
      <ReasonDialog
        open={dialog === 'dispute'}
        onClose={() => setDialog(null)}
        title={t('customer.raiseDispute')}
        description="Our team reviews the chat, the locked quote and the invoice, and replies within 48 hours."
        label="What went wrong?"
        help="Describe the problem and what would put it right."
        confirmLabel="Open dispute"
        minLength={10}
        onSubmit={(reason) => raiseDispute.silent(job.id, reason)}
      />
      <KlarnaCheckout job={job} open={paying} onClose={closePay} />
    </>
  );
}
