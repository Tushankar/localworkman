// Spec 4.7B.2: three-party review mediation room, shared by the customer, trader and
// admin portals. A negative review (3 stars or fewer, or complaint wording) is held
// before publication; the customer, the provider and an impartial platform mediator
// talk it through here with the job evidence beside them, and the mediator records
// the verdict. Layout: transcript on the left, held review + evidence on the right,
// both panes scrolling inside a frame that fills the window under the top bar.

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bot, Gavel, Lock, Send, ShieldCheck } from 'lucide-react';
import { StarFilledIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { findReviewDispute, mediationPartyOf, MEDIATION_VERDICTS } from '../../services/enterpriseService';
import { formatGBP, KLARNA_LABELS } from '../../utils/formatters';
import { fmtDate, fmtDateTime, fmtTime } from '../../utils/time';
import { KlarnaBadge, PayoutBadge } from '../badges';
import { Avatar, Badge, Banner, EmptyState, ErrorState, Field, Panel, Skeleton, Spinner, Stars, Tabs, Timeline, useLoad } from '../ui';
import {
  PARTY_LABEL,
  RoomStatusBadge,
  ReviewStatusBadge,
  reviewStatusOf,
  VERDICT_HELP,
  VERDICT_LABEL,
  VERDICT_TONE,
} from './reviewStatus';
import '../../styles/v2-mediation.css';

const PARTY_TONE = { customer: 'sch', provider: 'done', mediator: 'info' };
const dayKey = (iso) => new Date(iso).toDateString();
const portalOf = (role) => (role === 'admin' ? 'admin' : role === 'trader' ? 'trader' : 'customer');

/** Room height: the window minus the page's distance from the top (top bar, padding) */
function useFillWindow(ref, key) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => {
      const scroller = el.closest('.pt-body');
      const top = el.getBoundingClientRect().top + (scroller ? scroller.scrollTop : window.scrollY);
      el.style.setProperty('--md-top', `${Math.max(0, Math.round(top))}px`);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref, key]);
}

function PartyTag({ party }) {
  return <Badge tone={PARTY_TONE[party] || 'off'} className="md-party">{PARTY_LABEL[party] || party}</Badge>;
}

// ---------- transcript ----------

function Transcript({ dispute, me }) {
  const ref = useRef(null);
  const count = dispute.mediationTranscript.length;
  // Newest message in view on open and after every post
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  let lastDay = null;
  return (
    <div className="pt-thread md-thread" ref={ref} role="log" aria-live="polite" aria-label="Mediation transcript" tabIndex={0}>
      {dispute.mediationTranscript.map((m) => {
        const showDay = dayKey(m.at) !== lastDay;
        lastDay = dayKey(m.at);
        const mine = m.authorId && m.authorId === me.id;
        const name = (m.author || '').replace(/\s*\(Mediator\)$/, '');
        return (
          <Fragment key={m.id}>
            {showDay && <div className="pt-day">{fmtDate(m.at)}</div>}
            {m.party === 'system' ? (
              <div className="md-sys">
                {/AI/.test(m.author) ? <Bot size={14} aria-hidden="true" /> : <ShieldCheck size={14} aria-hidden="true" />}
                <div>
                  <div className="md-sys-meta">
                    <b>{m.author}</b>
                    <PartyTag party="system" />
                    <time dateTime={m.at}>{fmtTime(m.at)}</time>
                  </div>
                  <p>{m.text}</p>
                </div>
              </div>
            ) : (
              <div className={`pt-msgrow ${mine ? 'is-mine' : ''}`}>
                {!mine && <Avatar size="sm" name={name} label={m.party === 'mediator' ? 'LW' : undefined} />}
                <div className={`pt-msg ${mine ? 'is-mine' : ''}`}>
                  <div className="pt-msg-meta md-meta">
                    <b>{mine ? 'You' : name}</b>
                    <PartyTag party={m.party} />
                    <time dateTime={m.at}>{fmtTime(m.at)}</time>
                  </div>
                  <div className={`pt-bubble ${m.party === 'mediator' && !mine ? 'is-support' : ''}`}>{m.text}</div>
                </div>
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

function MediationComposer({ dispute, disabledReason, primary }) {
  const { postMediationMessage } = useMarketplace();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const taRef = useRef(null);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(140, Math.max(ta.scrollHeight, 40))}px`;
  }, [text]);

  if (disabledReason) {
    return (
      <div className="pt-composer">
        <div className="pt-composer-note">
          <Lock size={14} aria-hidden="true" /> {disabledReason}
        </div>
      </div>
    );
  }

  const submit = (e) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    const res = postMediationMessage.silent(dispute.id, text);
    setSending(false);
    if (res.ok) {
      setText('');
      setError('');
    } else setError(res.error);
  };

  const id = `md-composer-${dispute.id}`;
  return (
    <form className="pt-composer md-composer" onSubmit={submit}>
      <div className="pt-composer-box">
        <label htmlFor={id} className="visually-hidden">
          Message to the mediation room
        </label>
        <textarea
          id={id}
          ref={taRef}
          className="lw-textarea"
          placeholder="Write to both parties"
          rows={1}
          maxLength={2000}
          value={text}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={`${id}-note`}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e);
          }}
        />
        <div className="pt-composer-bar">
          <span className="pt-composer-hint pt-hide-sm" aria-hidden="true">
            Enter to send, Shift+Enter for a new line
          </span>
          <button type="submit" className={`lw-btn ${primary ? 'lw-btn-primary' : 'lw-btn-outline'} lw-btn-sm pt-send`} aria-busy={sending || undefined} disabled={!text.trim()}>
            {sending ? <Spinner /> : <Send size={15} aria-hidden="true" />}
            Send
          </button>
        </div>
      </div>
      <div id={`${id}-note`} className={`pt-composer-note ${error ? 'is-error' : ''}`} role={error ? 'alert' : undefined}>
        {error || 'Everyone in the room sees every message. Moderated: stay factual and polite.'}
      </div>
    </form>
  );
}

// ---------- held review ----------

function ReviewCard({ job, dispute }) {
  const r = job?.review;
  if (!r) {
    return (
      <Panel title="The review">
        <p className="pt-muted pt-small md-flat">The review record is no longer on this job.</p>
      </Panel>
    );
  }
  const st = reviewStatusOf(r);
  return (
    <Panel
      title={st === 'published' ? 'Published review' : st === 'removed' ? 'Removed review' : 'Held review'}
      actions={<ReviewStatusBadge review={r} />}
      className="md-panel"
    >
      <div className="md-review">
        <div className="md-review-top">
          <Stars value={r.rating} />
          <span className="pt-strong pt-num">{r.rating} of 5</span>
          <span className="pt-muted pt-small">{fmtDate(r.revisedAt || r.at)}</span>
        </div>
        <p className="md-review-text">{r.text}</p>
        <p className="md-review-by pt-small pt-muted">
          {job.customer} reviewing {job.traderName}
          {r.technician ? <>, work by <b>{r.technician}</b></> : null}
        </p>
        {r.revised && <p className="md-note pt-small">Revised after mediation{r.revisedAt ? ` on ${fmtDate(r.revisedAt)}` : ''}.</p>}
        {r.photos?.length > 0 && (
          <div className="pt-thumbs">
            {r.photos.map((src, i) => (
              <div className="pt-thumb" key={i}>
                <img src={src} alt={`Review photo ${i + 1}`} width="72" height="72" />
              </div>
            ))}
          </div>
        )}
        <div className="md-hold">
          <Bot size={14} aria-hidden="true" />
          <span>
            <b>Why it was held:</b> {dispute.aiFlagReason}
          </span>
        </div>
      </div>
    </Panel>
  );
}

// ---------- verdict (mediator), revision (customer), outcome (everyone) ----------

function VerdictForm({ dispute }) {
  const { mediationVerdict, showToast } = useMarketplace();
  const [verdict, setVerdict] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!verdict) return setError('Choose a verdict.');
    if (note.trim().length < 10) {
      setError('Explain the verdict to both parties, at least 10 characters.');
      document.getElementById('md-verdict-note')?.focus();
      return undefined;
    }
    const res = mediationVerdict.silent(dispute.id, { verdict, note });
    if (!res.ok) return setError(res.error);
    showToast(`${dispute.id}: ${VERDICT_LABEL[verdict].toLowerCase()}`);
    return undefined;
  };

  return (
    <Panel title="Record a verdict" description="Decide on the evidence, not on who argues hardest. Both parties are notified." className="md-panel">
      <form className="pt-form md-form" onSubmit={submit} noValidate>
        <fieldset className="pt-fieldset md-choices">
          <legend className="visually-hidden">Verdict</legend>
          {Object.keys(MEDIATION_VERDICTS).map((k) => (
            <label key={k} className="md-choice">
              <input
                type="radio"
                name={`md-verdict-${dispute.id}`}
                value={k}
                checked={verdict === k}
                onChange={() => {
                  setVerdict(k);
                  setError('');
                }}
              />
              <span>
                <strong>{VERDICT_LABEL[k] || MEDIATION_VERDICTS[k]}</strong>
                <small>{VERDICT_HELP[k]}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <Field label="Explanation to both parties" error={error} help="Posted in the transcript with the verdict." htmlFor="md-verdict-note">
          {(a) => (
            <textarea
              {...a}
              id="md-verdict-note"
              className="lw-textarea"
              rows={3}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError('');
              }}
            />
          )}
        </Field>
        <button type="submit" className="lw-btn lw-btn-primary">
          <Gavel size={15} aria-hidden="true" /> Record verdict
        </button>
      </form>
    </Panel>
  );
}

function ReviseForm({ dispute, review }) {
  const { reviseReview, showToast } = useMarketplace();
  const [rating, setRating] = useState(review?.rating || 0);
  const [text, setText] = useState(review?.text || '');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!rating) return setError('Choose a star rating from 1 to 5.');
    if (text.trim().length < 10) return setError('Write at least a sentence about the job.');
    const res = reviseReview.silent(dispute.id, { rating, text });
    if (!res.ok) return setError(res.error);
    showToast('Your revised review is published');
    return undefined;
  };

  return (
    <Panel title="Revise your review" description="You can change the rating and the text once. The new version publishes straight away." className="md-panel">
      <form className="pt-form md-form" onSubmit={submit} noValidate>
        <fieldset className="pt-fieldset">
          <legend className="pt-label">Rating</legend>
          <div className="pt-rate">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={n <= rating} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)}>
                <StarFilledIcon size={18} />
              </button>
            ))}
          </div>
        </fieldset>
        <Field label="Your review" error={error} htmlFor="md-revise-text">
          {(a) => (
            <textarea
              {...a}
              id="md-revise-text"
              className="lw-textarea"
              rows={4}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
            />
          )}
        </Field>
        <button type="submit" className="lw-btn lw-btn-primary">
          Post revised review
        </button>
      </form>
    </Panel>
  );
}

function Outcome({ dispute, mediatorName, job }) {
  const v = dispute.finalVerdict;
  const closedByRevision = v === 'revised' && dispute.status === 'closed';
  return (
    <Panel title="Verdict" actions={<Badge tone={VERDICT_TONE[v] || 'off'}>{VERDICT_LABEL[v] || v}</Badge>} className="md-panel">
      <div className="md-outcome">
        {dispute.verdictNote && <blockquote className="pt-quote">{dispute.verdictNote}</blockquote>}
        <p className="pt-small pt-muted md-flat">
          {mediatorName ? `${mediatorName}, ` : ''}
          {fmtDateTime(dispute.decidedAt)}
        </p>
        {v === 'published' && <p className="pt-small md-flat">The review is public and counts towards the rating.</p>}
        {v === 'removed' && <p className="pt-small md-flat">The review is not shown publicly and does not count towards the rating.</p>}
        {v === 'revised' && !closedByRevision && <p className="pt-small md-flat">Waiting for {job?.customer || 'the customer'} to post a revised review. The original stays hidden until then.</p>}
        {closedByRevision && <p className="pt-small md-flat">The revised review was posted and published. This room is closed.</p>}
      </div>
    </Panel>
  );
}

// ---------- evidence ----------

const SENDER_LABEL = { customer: 'Customer', trader: 'Provider', admin: 'Support', system: 'System' };

function Evidence({ job }) {
  const [tab, setTab] = useState('chat');
  if (!job) {
    return (
      <Panel title="Evidence" className="md-panel">
        <ErrorState title="The job record could not be loaded" text="The evidence for this room is unavailable. The transcript is unaffected." />
      </Panel>
    );
  }
  const p = job.proposal;
  return (
    <section className="pt-panel md-panel md-evidence" aria-label="Evidence">
      <div className="pt-panel-head">
        <div>
          <h2>Evidence</h2>
          <p>From the job record, read-only.</p>
        </div>
      </div>
      <Tabs
        label="Evidence"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'chat', label: 'Chat history' },
          { value: 'quote', label: 'Quote lock' },
          { value: 'done', label: 'Completion' },
          { value: 'pay', label: 'Payment' },
        ]}
      />
      <div className="md-evidence-body" role="tabpanel">
        {tab === 'chat' &&
          (job.messages?.length ? (
            <ol className="md-log">
              {job.messages.map((m) => (
                <li key={m.id} className={m.sender === 'system' || m.kind === 'system' ? 'is-system' : ''}>
                  <div className="md-log-meta">
                    <b>{m.author}</b>
                    <span>{SENDER_LABEL[m.sender] || m.sender}</span>
                    <time dateTime={m.at}>{fmtDateTime(m.at)}</time>
                  </div>
                  {m.text && <p>{m.text}</p>}
                  {m.attachments?.length > 0 && (
                    <span className="pt-small pt-muted">
                      {m.attachments.length} attachment{m.attachments.length > 1 ? 's' : ''}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No messages on this job" />
          ))}

        {tab === 'quote' &&
          (p ? (
            <>
              <dl className="pt-dl md-dl">
                <dt>Proposal</dt>
                <dd>
                  <span className="pt-row">
                    v{p.version} <Badge tone={p.status === 'LOCKED' ? 'ok' : 'off'}>{p.status === 'LOCKED' ? 'Locked' : p.status?.toLowerCase()}</Badge>
                  </span>
                </dd>
                {p.base != null && (
                  <>
                    <dt>Labour</dt>
                    <dd className="pt-num">{formatGBP(p.base)}</dd>
                  </>
                )}
                {p.parts != null && (
                  <>
                    <dt>Parts</dt>
                    <dd className="pt-num">{formatGBP(p.parts)}</dd>
                  </>
                )}
                <dt>Total inc. VAT</dt>
                <dd className="pt-num pt-strong">{formatGBP(p.total)}</dd>
                <dt>Arrival</dt>
                <dd>{p.arrival || 'Not set'}</dd>
                {p.notes && (
                  <>
                    <dt>Scope notes</dt>
                    <dd>{p.notes}</dd>
                  </>
                )}
              </dl>
              {job.quoteHistory?.length > 0 && (
                <table className="md-mini">
                  <caption className="visually-hidden">Quote history</caption>
                  <thead>
                    <tr>
                      <th>Version</th>
                      <th>Event</th>
                      <th className="num">Total</th>
                      <th className="num">When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {job.quoteHistory.map((q, i) => (
                      <tr key={i}>
                        <td>v{q.version}</td>
                        <td>
                          {q.type === 'quote' ? 'Quote' : q.type === 'accepted' ? 'Accepted' : q.type === 'counter' ? 'Counter-offer' : q.type} by {q.by === 'trader' ? 'provider' : q.by}
                        </td>
                        <td className="num">{formatGBP(q.total ?? q.amount)}</td>
                        <td className="num pt-muted">{fmtDate(q.at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <EmptyState title="No quote on this job" text="The provider never sent a formal proposal." />
          ))}

        {tab === 'done' && (
          <>
            {job.timeline?.length ? (
              <Timeline items={job.timeline.map((e) => ({ text: e.text.replace(/\s[—–]\s/g, ': '), at: e.at, when: fmtDateTime(e.at) }))} />
            ) : (
              <EmptyState title="No timeline events" />
            )}
            <h3 className="md-subhead">Job photos</h3>
            {job.photos?.length ? (
              <div className="pt-thumbs">
                {job.photos.map((src, i) => (
                  <div className="pt-thumb" key={i}>
                    <img src={src} alt={`Job photo ${i + 1}`} width="72" height="72" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="pt-small pt-muted md-flat">No photos were uploaded for this job.</p>
            )}
          </>
        )}

        {tab === 'pay' &&
          (job.invoice || job.klarna ? (
            <dl className="pt-dl md-dl">
              <dt>Klarna</dt>
              <dd>
                <KlarnaBadge job={job} />
              </dd>
              {job.invoice && (
                <>
                  <dt>Invoice</dt>
                  <dd>{job.invoice.number}</dd>
                  <dt>Amount</dt>
                  <dd className="pt-num">{formatGBP(job.invoice.amount)}</dd>
                </>
              )}
              <dt>Option</dt>
              <dd>{KLARNA_LABELS[job.klarna?.option] || 'Not chosen'}</dd>
              <dt>Reference</dt>
              <dd>{job.klarna?.ref || 'None yet'}</dd>
              <dt>Paid</dt>
              <dd>{job.klarna?.paidAt ? fmtDateTime(job.klarna.paidAt) : 'Not paid'}</dd>
              {job.klarna?.refundedAmount ? (
                <>
                  <dt>Refunded</dt>
                  <dd className="pt-num">{formatGBP(job.klarna.refundedAmount)}</dd>
                </>
              ) : null}
              <dt>Provider payout</dt>
              <dd>
                <PayoutBadge status={job.klarna?.payoutStatus} />
              </dd>
            </dl>
          ) : (
            <EmptyState title="No invoice yet" text="Payment evidence appears once an invoice is issued." />
          ))}
      </div>
    </section>
  );
}

// ---------- page ----------

export default function MediationRoom() {
  const { id } = useParams();
  const { rawState, currentUser, can } = useMarketplace();
  const loading = useLoad(`mediation-${id}`);
  const dispute = findReviewDispute(rawState, id);
  const party = dispute ? mediationPartyOf(rawState, dispute, currentUser) : null;
  const job = useMemo(() => (dispute ? rawState.jobs.find((j) => j.id === dispute.jobId) : null), [rawState.jobs, dispute]);
  const portal = portalOf(currentUser?.role);
  const backTo = portal === 'admin' ? '/admin/mediation' : portal === 'trader' ? '/trader/reviews' : '/customer/jobs';
  const backLabel = portal === 'admin' ? 'Mediation' : portal === 'trader' ? 'Reviews' : 'My jobs';
  const pageRef = useRef(null);
  useFillWindow(pageRef, `${loading}-${!!dispute}`);

  if (loading) {
    return (
      <div className="md-page" ref={pageRef} aria-busy="true">
        <div className="md-head">
          <Skeleton width="38%" height={24} />
          <Skeleton width="62%" height={12} style={{ marginTop: 8 }} />
        </div>
        <div className="md-room">
          <Skeleton height="100%" style={{ borderRadius: 'var(--radius-card)', minHeight: 320 }} />
          <Skeleton height="100%" style={{ borderRadius: 'var(--radius-card)', minHeight: 320 }} />
        </div>
      </div>
    );
  }

  if (!party) {
    const adminNoAccess = dispute && currentUser?.role === 'admin';
    return (
      <div className="pt-panel">
        <ErrorState
          title={adminNoAccess ? 'You do not have access to mediation' : 'We could not find this mediation room'}
          text={
            adminNoAccess
              ? 'Mediation rooms are part of Disputes and mediation. Ask a Super Admin to add it to your role.'
              : `There is no mediation room ${id} that you are part of. Only the customer, the provider and platform mediators can open it.`
          }
          action={
            <Link to={backTo} className="lw-btn lw-btn-outline">
              Back to {backLabel.toLowerCase()}
            </Link>
          }
        />
      </div>
    );
  }

  const closed = dispute.status === 'closed';
  const isMediator = party === 'mediator';
  const canDecide = isMediator && can('disputes', 'approve');
  const canWrite = !isMediator || can('disputes', 'write');
  const mediator = dispute.mediatorId ? rawState.users.find((u) => u.id === dispute.mediatorId) : null;
  const customerName = job?.customer || rawState.users.find((u) => u.id === dispute.customerId)?.name || 'Customer';
  const providerName = job?.traderName || rawState.traders.find((t) => t.id === dispute.providerId)?.name || 'Provider';
  const showVerdict = canDecide && dispute.status === 'open';
  const showRevise = party === 'customer' && dispute.status === 'awaiting_revision';

  return (
    <div className="md-page" ref={pageRef}>
      <nav className="pt-crumbs md-crumbs" aria-label="Breadcrumb">
        <Link to={backTo}>{backLabel}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{dispute.id}</span>
      </nav>
      <header className="md-head">
        <div className="md-head-main">
          <h1>
            Review mediation {dispute.id} <RoomStatusBadge status={dispute.status} />
          </h1>
          <p className="md-head-meta">
            {job ? (
              <Link className="pt-link" to={`/${portal}/jobs/${dispute.jobId}`}>
                {dispute.jobId}, {job.title}
              </Link>
            ) : (
              <span>{dispute.jobId}</span>
            )}
            <span aria-hidden="true">·</span>
            <span>
              {customerName} <span className="pt-muted">(customer)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {providerName} <span className="pt-muted">(provider)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {mediator ? mediator.name : 'Mediator not joined yet'} {mediator && <span className="pt-muted">(mediator)</span>}
            </span>
            <span aria-hidden="true">·</span>
            <span className="pt-muted">Opened {fmtDateTime(dispute.openedAt)}</span>
          </p>
        </div>
      </header>

      <div className="md-room">
        <section className="pt-panel md-pane md-chat" aria-label="Mediation transcript">
          <div className="pt-panel-head md-pane-head">
            <div>
              <h2>Transcript</h2>
              <p>Reviews of 3★ or less, or with complaint wording, stay unpublished until an impartial Local Workman mediator decides on the evidence.</p>
            </div>
          </div>
          <Transcript dispute={dispute} me={currentUser} />
          <MediationComposer
            dispute={dispute}
            primary={!showVerdict && !showRevise}
            disabledReason={
              closed
                ? 'This room is closed. The transcript is kept as a record.'
                : !canWrite
                  ? 'Your role can read this room but not post in it.'
                  : ''
            }
          />
        </section>

        <div className="md-pane md-side">
          <ReviewCard job={job} dispute={dispute} />
          {showVerdict && <VerdictForm dispute={dispute} />}
          {isMediator && !canDecide && !closed && (
            <Banner title="Verdicts need dispute approval">Your role can follow this room. A Super Admin or Operations Manager records the verdict.</Banner>
          )}
          {showRevise && <ReviseForm key={dispute.id} dispute={dispute} review={job?.review} />}
          {dispute.finalVerdict && <Outcome dispute={dispute} mediatorName={mediator?.name} job={job} />}
          {!dispute.finalVerdict && !isMediator && (
            <p className="md-wait pt-small pt-muted">
              Nothing is published while the room is open. The mediator reads the transcript and the evidence below, then records a verdict you will both be told about.
            </p>
          )}
          <Evidence job={job} />
        </div>
      </div>
    </div>
  );
}
