// The job conversation (spec §4.2 Real-Time Quote Negotiation Chat, §4.4 AI Moderator).
// Shared by the customer and trader job rooms, the Messages inbox and admin views.
// Proposal, counter and visit-time messages render as structured cards; role
// actions are injected by the caller.
// variant="trader" renders the trader portal look (tu-* classes from trader-ui.css,
// scoped by the page's `.tp` root); every other caller keeps the default markup.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertIcon, CalendarIcon, CheckIcon, FileIcon, FlagIcon, ImageIcon, LockIcon, SendIcon, ShieldIcon, XIcon } from '../../components/Icons';
import { QUOTABLE_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { moderateText } from '../../services/moderationService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, fmtTime } from '../../utils/time';
import { broadcastTyping, fileToAttachment, useTyping } from '../messages/typing';
import { Avatar, Dialog, Field, Spinner } from '../ui';

const dayKey = (iso) => new Date(iso).toDateString();
const fmtSlot = (iso) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const contactAllowed = (settings, job) =>
  settings?.moderation?.allowContactAfterBooking && ['SCHEDULED', 'WORK COMPLETED', 'PAID & CLOSED'].includes(job?.stage);

/** Pair each proposal/counter message with its quoteHistory entry, by order */
function useThreadItems(job) {
  return useMemo(() => {
    const quotes = (job.quoteHistory || []).filter((q) => q.type === 'quote');
    const counters = (job.quoteHistory || []).filter((q) => q.type === 'counter');
    let qi = 0;
    let ci = 0;
    return job.messages.map((m) => {
      if (m.kind === 'proposal') return { msg: m, quote: quotes[qi++] || null };
      if (m.kind === 'counter') return { msg: m, counter: counters[ci++] || null };
      return { msg: m };
    });
  }, [job.messages, job.quoteHistory]);
}

export function ProposalCard({ job, entry, viewer, actions }) {
  const { t } = useTranslation();
  const p = job.proposal;
  const isCurrent = p && entry && entry.version === p.version;
  const total = isCurrent ? p.total : entry?.total;
  let status;
  let cls = '';
  let tone = 'wait';
  if (!isCurrent) {
    status = `Replaced by v${p?.version}`;
    cls = 'is-stale';
    tone = 'off';
  } else if (p.status === 'LOCKED') {
    status = 'Accepted and locked';
    cls = 'is-locked';
    tone = 'ok';
  } else if (p.status === 'COUNTERED') {
    status = 'Countered';
    tone = 'off';
  } else if (p.status === 'DECLINED') {
    status = 'Declined';
    cls = 'is-stale';
    tone = 'off';
  } else {
    status = viewer === 'customer' ? 'Awaiting your answer' : 'Awaiting customer';
    tone = viewer === 'customer' ? 'act' : 'wait';
  }

  return (
    <article className={`pt-proposal ${cls}`} aria-label={`Proposal version ${entry?.version}`}>
      <div className="pt-proposal-head">
        <span>
          {cls === 'is-locked' ? <LockIcon size={14} /> : <ShieldIcon size={14} />}
          {t('chat.proposal')}, v{entry?.version}
        </span>
        <span className={`pt-proposal-status is-${tone}`}>{status}</span>
      </div>
      <div className="pt-proposal-body">
        <div className="pt-proposal-total">
          <span className="pt-muted">Fixed total, inc. VAT</span>
          <strong>{formatGBP(total)}</strong>
        </div>
        {isCurrent && (
          <>
            <dl className="pt-proposal-lines">
              <dt>Labour and call-out</dt>
              <dd>{formatGBP(p.base)}</dd>
              <dt>Parts and materials</dt>
              <dd>{formatGBP(p.parts)}</dd>
              <dt>Scheduled arrival</dt>
              <dd>{p.arrival}</dd>
            </dl>
            {p.notes && <p className="pt-proposal-note">{p.notes}</p>}
          </>
        )}
      </div>
      {isCurrent && actions && <div className="pt-proposal-actions">{actions}</div>}
    </article>
  );
}

function CounterCard({ job, entry, viewer, actions }) {
  const p = job.proposal;
  const isOpen = p?.status === 'COUNTERED' && p.counter && entry && Math.abs(p.counter.amount - entry.total) < 0.001 && entry.version === p.version;
  // The quote this counter answers, so both sides see the gap at a glance
  const quoted = (job.quoteHistory || []).find((q) => q.type === 'quote' && q.version === entry?.version)?.total;
  const gap = quoted != null && entry?.total != null ? Math.round((quoted - entry.total) * 100) / 100 : null;
  const tone = !isOpen ? 'off' : viewer === 'trader' ? 'act' : 'wait';
  return (
    <article className={`pt-proposal pt-counter ${isOpen ? '' : 'is-stale'}`} aria-label="Counter-offer">
      <div className="pt-proposal-head">
        <span>{viewer === 'customer' ? 'Your counter-offer' : 'Counter-offer'}</span>
        <span className={`pt-proposal-status is-${tone}`}>{isOpen ? (viewer === 'customer' ? 'Awaiting trader' : 'Awaiting your answer') : 'Answered'}</span>
      </div>
      <div className="pt-proposal-body">
        <div className="pt-proposal-total">
          <span className="pt-muted">Offered total</span>
          <strong>{formatGBP(entry?.total)}</strong>
        </div>
        {gap != null && gap !== 0 && (
          <p className="pt-counter-gap">
            Against {viewer === 'trader' ? 'your' : 'the'} quote of {formatGBP(quoted)}: <b>{formatGBP(Math.abs(gap))} {gap > 0 ? 'lower' : 'higher'}</b>
          </p>
        )}
        {entry?.note && <blockquote className="pt-proposal-note pt-counter-note">{entry.note}</blockquote>}
      </div>
      {isOpen && actions && <div className="pt-proposal-actions">{actions}</div>}
    </article>
  );
}

/** Site-visit times offered by one side; the other side picks one */
function TimesCard({ job, msg, viewer }) {
  const { acceptVisitTime } = useMarketplace();
  const canPick = msg.status === 'open' && viewer !== 'admin' && msg.sender !== viewer;
  const statusLabel =
    msg.status === 'accepted' ? 'Time agreed' : msg.status === 'superseded' ? 'Replaced by newer times' : msg.sender === viewer ? 'Waiting for a reply' : 'Pick a time that suits you';
  return (
    <article className={`pt-proposal ${msg.status === 'accepted' ? 'is-locked' : msg.status === 'superseded' ? 'is-stale' : ''}`} aria-label="Suggested visit times">
      <div className="pt-proposal-head">
        <span>
          <CalendarIcon size={14} /> Site visit times
        </span>
        <span>{statusLabel}</span>
      </div>
      <div className="pt-proposal-body">
        {msg.text && <p className="pt-proposal-note" style={{ margin: 0 }}>{msg.text}</p>}
        <div className="pt-slots">
          {msg.slots.map((slot) => {
            const chosen = msg.chosen === slot;
            return canPick ? (
              <button key={slot} type="button" className="pt-slot" onClick={() => acceptVisitTime(job.id, msg.id, slot)}>
                {fmtSlot(slot)}
              </button>
            ) : (
              <span key={slot} className={`pt-slot is-static ${chosen ? 'is-chosen' : ''}`}>
                {chosen && <CheckIcon size={14} />} {fmtSlot(slot)}
              </span>
            );
          })}
        </div>
      </div>
    </article>
  );
}

function Attachments({ files }) {
  return (
    <div className="pt-attachments">
      {files.map((f, i) =>
        f.type?.startsWith('image/') ? (
          <a key={i} className="pt-att-img" href={f.dataUrl} target="_blank" rel="noreferrer" aria-label={`Open photo ${f.name}`}>
            <img src={f.dataUrl} alt="" width={f.width || 160} height={f.height || 120} loading="lazy" />
          </a>
        ) : (
          <a key={i} className="pt-att-file" href={f.dataUrl} download={f.name}>
            <FileIcon size={16} />
            <span>{f.name}</span>
            <small>{Math.max(1, Math.round((f.size || 0) / 1024))} KB</small>
          </a>
        )
      )}
    </div>
  );
}

const REPORT_REASONS = ['Asking to pay or talk outside Local Workman', 'Abusive or threatening', 'Spam or a scam', 'Something else'];

function ReportDialog({ open, onClose, job, msg }) {
  const { reportMessage } = useMarketplace();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) {
      setDone(false);
      setError('');
      setReason(REPORT_REASONS[0]);
    }
  }, [open]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={done ? 'Report sent' : 'Report this message'}
      description={done ? 'Our safety team reviews reports within 24 hours. The other person is not told who reported them.' : 'Tell us what is wrong. The message stays visible while we review it.'}
      footer={
        done ? (
          <button type="button" className="lw-btn lw-btn-primary" onClick={onClose}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => {
                const res = reportMessage.silent(job.id, msg.id, reason);
                if (res.ok) setDone(true);
                else setError(res.error);
              }}
            >
              Send report
            </button>
          </>
        )
      }
    >
      {!done && msg && (
        <div className="pt-stack">
          <blockquote className="pt-quote">{msg.text || 'Attachment'}</blockquote>
          <fieldset className="pt-fieldset">
            <legend className="pt-label">Reason</legend>
            <div className="pt-choices">
              {REPORT_REASONS.map((r) => (
                <label key={r} className="pt-choice">
                  <input type="radio" name="report-reason" checked={reason === r} onChange={() => setReason(r)} />
                  <span className="pt-choice-body">
                    <strong>{r}</strong>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p className="pt-help is-error" role="alert">{error}</p>}
        </div>
      )}
    </Dialog>
  );
}

/**
 * viewer: 'customer' | 'trader' | 'admin'
 * proposalActions / counterActions: nodes rendered on the live card only
 * variant: 'trader' for the trader portal look; omitted everywhere else
 * intro: optional line shown at the top of the trader thread
 */
export function ChatThread({ variant, ...props }) {
  return variant === 'trader' ? <TraderThread {...props} /> : <DefaultThread {...props} />;
}

function DefaultThread({ job, viewer, proposalActions, counterActions }) {
  const items = useThreadItems(job);
  const endRef = useRef(null);
  const other = viewer === 'customer' ? 'trader' : 'customer';
  const otherTyping = useTyping(job.id, other);
  const [reporting, setReporting] = useState(null);

  // Pin the thread to its newest message without scrolling the page around it
  useLayoutEffect(() => {
    const log = endRef.current?.parentElement;
    if (log) log.scrollTop = log.scrollHeight;
  }, [job.messages.length, otherTyping]);

  // Read receipt on my latest message
  const lastMine = viewer !== 'admin' ? [...job.messages].reverse().find((m) => m.sender === viewer && m.kind !== 'system') : null;
  const otherReadAt = job.reads?.[other] ? new Date(job.reads[other]).getTime() : 0;
  const seen = lastMine && otherReadAt >= new Date(lastMine.at).getTime();

  let lastDay = null;
  let prevSender = null;
  return (
    <div className="pt-thread" role="log" aria-live="polite" aria-label="Conversation" tabIndex={0}>
      {items.map(({ msg, quote, counter }) => {
        const day = dayKey(msg.at);
        const showDay = day !== lastDay;
        lastDay = day;
        const isSystem = msg.kind === 'system' || msg.sender === 'system';
        const grouped = !showDay && prevSender === msg.sender && !isSystem;
        prevSender = isSystem ? null : msg.sender;
        const mine = msg.sender === viewer;
        let body;
        if (msg.kind === 'proposal') body = <ProposalCard job={job} entry={quote} viewer={viewer} actions={proposalActions} />;
        else if (msg.kind === 'counter') body = <CounterCard job={job} entry={counter} viewer={viewer} actions={counterActions} />;
        else if (msg.kind === 'times') body = <TimesCard job={job} msg={msg} viewer={viewer} />;
        else if (!isSystem)
          body = (
            <>
              {msg.text && <div className={`pt-bubble ${msg.sender === 'admin' ? 'is-support' : ''}`}>{msg.text}</div>}
              {msg.attachments?.length > 0 && <Attachments files={msg.attachments} />}
            </>
          );
        const card = ['proposal', 'counter', 'times'].includes(msg.kind);
        return (
          <FragmentWithDay key={msg.id} showDay={showDay} at={msg.at}>
            {isSystem ? (
              <div className="pt-sysmsg">
                <CheckIcon size={14} />
                <span>
                  {msg.text} <time dateTime={msg.at}>{fmtTime(msg.at)}</time>
                </span>
              </div>
            ) : (
              <div className={`pt-msgrow ${mine ? 'is-mine' : ''} ${grouped ? 'is-grouped' : ''}`}>
                {!mine && (
                  <Avatar size="sm" className={grouped ? 'is-hidden' : ''} name={msg.author} label={msg.sender === 'admin' ? 'LW' : undefined} />
                )}
                <div className={`pt-msg ${mine ? 'is-mine' : ''} ${card ? 'is-card' : ''}`}>
                  {!grouped && (
                    <div className="pt-msg-meta">
                      <b>{mine ? 'You' : msg.sender === 'admin' ? 'Local Workman Support' : msg.author}</b>
                      <time dateTime={msg.at}>{fmtTime(msg.at)}</time>
                    </div>
                  )}
                  {body}
                  {msg === lastMine && (
                    <span className="pt-receipt">
                      {seen ? (
                        <>
                          <CheckIcon size={12} /> Seen
                        </>
                      ) : (
                        'Delivered'
                      )}
                    </span>
                  )}
                </div>
                {!mine && viewer !== 'admin' && msg.sender !== 'admin' && msg.kind === 'text' && (
                  <button type="button" className="pt-iconbtn pt-report-btn" aria-label={`Report message from ${msg.author}`} title="Report" onClick={() => setReporting(msg)}>
                    <FlagIcon size={14} />
                  </button>
                )}
              </div>
            )}
          </FragmentWithDay>
        );
      })}
      {otherTyping && (
        <div className="pt-typing" aria-live="polite">
          <span className="pt-typing-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {other === 'trader' ? job.traderName : job.customer} is typing
        </div>
      )}
      <div ref={endRef} />
      <ReportDialog open={!!reporting} onClose={() => setReporting(null)} job={job} msg={reporting} />
    </div>
  );
}

function FragmentWithDay({ showDay, at, children }) {
  return (
    <>
      {showDay && <div className="pt-day">{fmtDate(at)}</div>}
      {children}
    </>
  );
}

// ---------- trader portal look (variant="trader") ----------

const firstName = (name) => (name || '').trim().split(/\s+/)[0];

function TraderProposalCard({ job, entry, viewer, actions }) {
  const p = job.proposal;
  const isCurrent = p && entry && entry.version === p.version;
  const total = isCurrent ? p.total : entry?.total;
  let status;
  let tone = '';
  if (!isCurrent) status = `Replaced by v${p?.version}`;
  else if (p.status === 'LOCKED') {
    status = 'Accepted';
    tone = 'ok';
  } else if (p.status === 'COUNTERED') {
    status = 'Countered';
    tone = 'warn';
  } else if (p.status === 'DECLINED') status = 'Declined';
  else status = viewer === 'customer' ? 'Awaiting your answer' : 'With customer';
  return (
    <article className={`tu-quote-card${isCurrent ? '' : ' is-stale'}`} aria-label={`Quote version ${entry?.version}`}>
      <div className="tu-between">
        <span className="tu-strong">Quote v{entry?.version}</span>
        <span className={`pt-badge${tone ? ` pt-badge--${tone}` : ''}`}>{status}</span>
      </div>
      {isCurrent && p.notes && <span className="tu-small tu-muted tu-pre">{p.notes}</span>}
      {isCurrent && (
        <span className="tu-small tu-muted">
          Labour {formatGBP(p.base)}, parts {formatGBP(p.parts)}. Arrival: {p.arrival}.
        </span>
      )}
      <span className="tu-strong tu-num tu-quote-total">
        {formatGBP(total)} <span className="tu-faint tu-small">inc. VAT</span>
      </span>
      {isCurrent && actions && <div className="tu-quote-actions">{actions}</div>}
    </article>
  );
}

function TraderCounterCard({ job, entry, viewer, actions }) {
  const p = job.proposal;
  const isOpen = p?.status === 'COUNTERED' && p.counter && entry && Math.abs(p.counter.amount - entry.total) < 0.001 && entry.version === p.version;
  const quoted = (job.quoteHistory || []).find((q) => q.type === 'quote' && q.version === entry?.version)?.total;
  const gap = quoted != null && entry?.total != null ? Math.round((quoted - entry.total) * 100) / 100 : null;
  return (
    <article className={`tu-quote-card${isOpen ? '' : ' is-stale'}`} aria-label="Counter-offer">
      <div className="tu-between">
        <span className="tu-strong">{viewer === 'customer' ? 'Your counter-offer' : 'Counter-offer'}</span>
        <span className={`pt-badge${isOpen && viewer === 'trader' ? ' pt-badge--warn' : ''}`}>
          {isOpen ? (viewer === 'customer' ? 'Awaiting trader' : 'Your answer') : 'Answered'}
        </span>
      </div>
      {entry?.note && <blockquote className="tu-quote-note">{entry.note}</blockquote>}
      {gap != null && gap !== 0 && (
        <span className="tu-small tu-muted">
          Against {viewer === 'trader' ? 'your' : 'the'} quote of {formatGBP(quoted)}: {formatGBP(Math.abs(gap))} {gap > 0 ? 'lower' : 'higher'}
        </span>
      )}
      <span className="tu-strong tu-num tu-quote-total">
        {formatGBP(entry?.total)} <span className="tu-faint tu-small">offered</span>
      </span>
      {isOpen && actions && <div className="tu-quote-actions">{actions}</div>}
    </article>
  );
}

function TraderTimesCard({ job, msg, viewer }) {
  const { acceptVisitTime } = useMarketplace();
  const canPick = msg.status === 'open' && viewer !== 'admin' && msg.sender !== viewer;
  const statusLabel =
    msg.status === 'accepted' ? 'Time agreed' : msg.status === 'superseded' ? 'Replaced by newer times' : msg.sender === viewer ? 'Waiting for a reply' : 'Pick a time';
  return (
    <article className={`tu-quote-card${msg.status === 'superseded' ? ' is-stale' : ''}`} aria-label="Suggested visit times">
      <div className="tu-between">
        <span className="tu-strong">Site visit times</span>
        <span className={`pt-badge${msg.status === 'accepted' ? ' pt-badge--ok' : ''}`}>{statusLabel}</span>
      </div>
      {msg.text && <span className="tu-small tu-muted tu-pre">{msg.text}</span>}
      <div className="pt-slots">
        {msg.slots.map((slot) => {
          const chosen = msg.chosen === slot;
          return canPick ? (
            <button key={slot} type="button" className="pt-slot" onClick={() => acceptVisitTime(job.id, msg.id, slot)}>
              {fmtSlot(slot)}
            </button>
          ) : (
            <span key={slot} className={`pt-slot is-static ${chosen ? 'is-chosen' : ''}`}>
              {chosen && <CheckIcon size={14} />} {fmtSlot(slot)}
            </span>
          );
        })}
      </div>
    </article>
  );
}

function TraderThread({ job, viewer, proposalActions, counterActions, intro }) {
  const items = useThreadItems(job);
  const endRef = useRef(null);
  const other = viewer === 'customer' ? 'trader' : 'customer';
  const otherTyping = useTyping(job.id, other);
  const [reporting, setReporting] = useState(null);

  useLayoutEffect(() => {
    const log = endRef.current?.parentElement;
    if (log) log.scrollTop = log.scrollHeight;
  }, [job.messages.length, otherTyping]);

  const lastMine = viewer !== 'admin' ? [...job.messages].reverse().find((m) => m.sender === viewer && m.kind !== 'system') : null;
  const otherReadAt = job.reads?.[other] ? new Date(job.reads[other]).getTime() : 0;
  const seen = lastMine && otherReadAt >= new Date(lastMine.at).getTime();

  let lastDay = null;
  return (
    <div className="tu-msgs" role="log" aria-live="polite" aria-label="Conversation" tabIndex={0}>
      {intro && <p className="tu-sys">{intro}</p>}
      {items.map(({ msg, quote, counter }) => {
        const day = dayKey(msg.at);
        const showDay = day !== lastDay;
        lastDay = day;
        const isSystem = msg.kind === 'system' || msg.sender === 'system';
        const mine = msg.sender === viewer;
        const card = ['proposal', 'counter', 'times'].includes(msg.kind);
        let body;
        if (msg.kind === 'proposal') body = <TraderProposalCard job={job} entry={quote} viewer={viewer} actions={proposalActions} />;
        else if (msg.kind === 'counter') body = <TraderCounterCard job={job} entry={counter} viewer={viewer} actions={counterActions} />;
        else if (msg.kind === 'times') body = <TraderTimesCard job={job} msg={msg} viewer={viewer} />;
        else if (!isSystem)
          body = (
            <>
              {msg.text && <div className={`tu-msg-b${msg.sender === 'admin' ? ' is-support' : ''}`}>{msg.text}</div>}
              {msg.attachments?.length > 0 && <Attachments files={msg.attachments} />}
            </>
          );
        const who = mine ? 'You' : msg.sender === 'admin' ? 'Local Workman Support' : firstName(msg.author);
        return (
          <FragmentWithTraderDay key={msg.id} showDay={showDay} at={msg.at}>
            {isSystem ? (
              <p className="tu-sys">
                {msg.text} <time dateTime={msg.at}>{fmtTime(msg.at)}</time>
              </p>
            ) : (
              <div className={`tu-msg${mine ? ' is-me' : ''}${card ? ' is-card' : ''}`}>
                {body}
                <span className="tu-msg-m">
                  {who}, <time dateTime={msg.at}>{fmtTime(msg.at)}</time>
                  {msg === lastMine && (seen ? ', seen' : ', delivered')}
                  {!mine && viewer !== 'admin' && msg.sender !== 'admin' && msg.kind === 'text' && (
                    <button type="button" className="tu-msg-report" aria-label={`Report message from ${msg.author}`} title="Report" onClick={() => setReporting(msg)}>
                      <FlagIcon size={12} />
                    </button>
                  )}
                </span>
              </div>
            )}
          </FragmentWithTraderDay>
        );
      })}
      {otherTyping && (
        <p className="tu-msg-m" aria-live="polite">
          {other === 'trader' ? job.traderName : job.customer} is typing
        </p>
      )}
      <div ref={endRef} />
      <ReportDialog open={!!reporting} onClose={() => setReporting(null)} job={job} msg={reporting} />
    </div>
  );
}

function FragmentWithTraderDay({ showDay, at, children }) {
  return (
    <>
      {showDay && <p className="tu-sys">{fmtDate(at)}</p>}
      {children}
    </>
  );
}

const PaperclipIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
  </svg>
);

const QUICK_REPLIES = {
  customer: ['Is there a call-out charge?', 'When is your earliest availability?', 'Can you send a fixed quote?', 'Do you need photos of the problem?'],
  trader: ['Could you send a photo of the problem?', 'I can visit to survey first.', 'Is there parking near the property?', 'I will send a fixed quote shortly.'],
};

function VisitTimesDialog({ open, onClose, job }) {
  const { proposeVisitTimes } = useMarketplace();
  const [slots, setSlots] = useState(['', '', '']);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) {
      setSlots(['', '', '']);
      setNote('');
      setError('');
    }
  }, [open]);
  const min = new Date(Date.now() + 3600000).toISOString().slice(0, 16);
  const submit = () => {
    const iso = slots.filter(Boolean).map((s) => new Date(s).toISOString());
    const res = proposeVisitTimes.silent(job.id, { slots: iso, note });
    if (res.ok) onClose();
    else setError(res.error);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Suggest visit times"
      description="Offer up to three times for a site visit or survey. The other side picks one and it is confirmed in the chat."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            Send times
          </button>
        </>
      }
    >
      <div className="pt-form">
        {slots.map((v, i) => (
          <Field key={i} label={`Option ${i + 1}`} optional={i > 0} htmlFor={`slot-${i}`}>
            {(a) => (
              <input
                {...a}
                className="lw-input"
                type="datetime-local"
                min={min}
                value={v}
                onChange={(e) => setSlots((s) => s.map((x, j) => (j === i ? e.target.value : x)))}
              />
            )}
          </Field>
        ))}
        <Field label="Note" optional htmlFor="slot-note" error={error}>
          {(a) => <textarea {...a} className="lw-textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="About 30 minutes to measure up" />}
        </Field>
      </div>
    </Dialog>
  );
}

/**
 * Composer with live AI-moderation preview (spec §4.4), attachments and quick replies.
 * variant="trader" renders the trader portal look; sendTone ('primary' | 'secondary')
 * picks the Send button style there, so a page keeps one filled primary.
 */
export function Composer({ job, disabled, disabledReason, viewer, variant, sendTone = 'primary' }) {
  const { t } = useTranslation();
  const { sendJobMessage, rawState, currentUser } = useMarketplace();
  const party = viewer || (currentUser?.role === 'admin' ? 'admin' : currentUser?.role);
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [strikes, setStrikes] = useState(null);
  const [sending, setSending] = useState(false);
  const [timesOpen, setTimesOpen] = useState(false);
  const taRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(160, Math.max(ta.scrollHeight, variant === 'trader' ? 40 : 44))}px`;
  }, [text, variant]);

  // Live check, before sending: the same rules the server applies
  const preview = useMemo(() => {
    if (party === 'admin' || text.trim().length < 6) return null;
    const res = moderateText(text, { rules: rawState.settings.moderation, contactAllowed: contactAllowed(rawState.settings, job) });
    return res.allowed ? null : res;
  }, [text, party, rawState.settings, job]);

  const addFiles = async (list) => {
    setError('');
    const room = 4 - files.length;
    const picked = Array.from(list || []).slice(0, room);
    try {
      const next = await Promise.all(picked.filter((f) => f.type.startsWith('image/') || f.type === 'application/pdf').map((f) => fileToAttachment(f)));
      if (next.length < picked.length) setError('Only photos and PDF files can be attached.');
      setFiles((f) => [...f, ...next]);
    } catch (e) {
      setError(e.message);
    }
  };

  const submit = (e) => {
    e?.preventDefault();
    if ((!text.trim() && !files.length) || sending) return;
    setSending(true);
    const res = sendJobMessage.silent(job.id, text, files);
    setSending(false);
    if (res.ok) {
      setText('');
      setFiles([]);
      setError('');
      setStrikes(null);
    } else {
      setError(res.error);
      setStrikes(res.moderation?.strikes ? res.moderation : null);
    }
  };

  if (disabled && variant === 'trader') {
    return (
      <div className="tu-composer-form">
        <p className="tu-composer-note">
          <LockIcon size={14} /> {disabledReason}
        </p>
      </div>
    );
  }

  if (disabled) {
    return (
      <div className="pt-composer">
        <div className="pt-composer-note">
          <LockIcon size={14} /> {disabledReason}
        </div>
      </div>
    );
  }

  const canPropose = party !== 'admin' && QUOTABLE_STAGES.includes(job.stage);
  const quick = QUICK_REPLIES[party] || [];
  const showQuick = quick.length > 0 && job.messages.filter((m) => m.sender === party).length < 3 && !text;

  if (variant === 'trader') {
    const flagged = error || preview || text.length > 1700;
    return (
      <form className="tu-composer-form" onSubmit={submit}>
        {showQuick && (
          <div className="pt-quick" role="group" aria-label="Quick replies">
            {quick.map((q) => (
              <button key={q} type="button" className="pt-quick-chip" onClick={() => setText(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        {files.length > 0 && (
          <div className="pt-att-tray">
            {files.map((f, i) => (
              <span key={i} className="pt-att-chip">
                {f.type.startsWith('image/') ? <img src={f.dataUrl} alt="" width="28" height="28" /> : <FileIcon size={16} />}
                <span>{f.name}</span>
                <button type="button" className="pt-iconbtn" aria-label={`Remove ${f.name}`} onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}>
                  <XIcon size={14} />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="tu-composer">
          <label htmlFor={`composer-${job.id}`} className="visually-hidden">
            {t('chat.placeholder')}
          </label>
          <textarea
            id={`composer-${job.id}`}
            ref={taRef}
            className="lw-textarea"
            placeholder={t('chat.placeholder')}
            value={text}
            rows={1}
            maxLength={2000}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={`composer-note-${job.id}`}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError('');
              if (party !== 'admin') broadcastTyping(job.id, party);
            }}
            onPaste={(e) => {
              if (e.clipboardData?.files?.length) {
                e.preventDefault();
                addFiles(e.clipboardData.files);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) submit(e);
            }}
          />
          <input ref={fileRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          <button type="button" className="tu-icon-btn" aria-label="Attach photos or a PDF" title="Attach photos or a PDF" disabled={files.length >= 4} onClick={() => fileRef.current?.click()}>
            <PaperclipIcon />
          </button>
          {canPropose && (
            <button type="button" className="tu-icon-btn" aria-label="Suggest visit times" title="Suggest visit times" onClick={() => setTimesOpen(true)}>
              <CalendarIcon size={18} />
            </button>
          )}
          <button
            type="submit"
            className={`lw-btn ${sendTone === 'secondary' ? 'lw-btn-outline' : 'lw-btn-primary'} tu-send`}
            aria-busy={sending || undefined}
            disabled={!text.trim() && !files.length}
          >
            {sending && <Spinner />}
            {t('action.send')}
          </button>
        </div>
        <div id={`composer-note-${job.id}`} className={`tu-composer-note${error ? ' is-error' : preview ? ' is-warn' : ''}`} role={error ? 'alert' : undefined} hidden={!flagged}>
          {error ? (
            <>
              <AlertIcon size={14} />
              <span>
                {error}
                {strikes &&
                  (strikes.strikes >= strikes.maxStrikes
                    ? ` That was warning ${strikes.maxStrikes} of ${strikes.maxStrikes}, so our safety team will review your account.`
                    : ` Warning ${strikes.strikes} of ${strikes.maxStrikes}. At ${strikes.maxStrikes}, our safety team reviews the account.`)}
              </span>
            </>
          ) : preview ? (
            <>
              <AlertIcon size={14} />
              <span>This looks like {preview.category === 'Contact Leakage' ? 'contact details' : preview.category === 'Anti-Circumvention' ? 'a link or an off-platform payment' : 'abusive language'} and will be blocked if sent.</span>
            </>
          ) : (
            text.length > 1700 && <span className="tu-num">{2000 - text.length} characters left</span>
          )}
        </div>
        <VisitTimesDialog open={timesOpen} onClose={() => setTimesOpen(false)} job={job} />
      </form>
    );
  }

  return (
    <form className="pt-composer" onSubmit={submit}>
      {showQuick && (
        <div className="pt-quick" role="group" aria-label="Quick replies">
          {quick.map((q) => (
            <button key={q} type="button" className="pt-quick-chip" onClick={() => setText(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div className="pt-att-tray">
          {files.map((f, i) => (
            <span key={i} className="pt-att-chip">
              {f.type.startsWith('image/') ? <img src={f.dataUrl} alt="" width="28" height="28" /> : <FileIcon size={16} />}
              <span>{f.name}</span>
              <button type="button" className="pt-iconbtn" aria-label={`Remove ${f.name}`} onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}>
                <XIcon size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="pt-composer-box">
        <label htmlFor={`composer-${job.id}`} className="visually-hidden">
          {t('chat.placeholder')}
        </label>
        <textarea
          id={`composer-${job.id}`}
          ref={taRef}
          className="lw-textarea"
          placeholder={t('chat.placeholder')}
          value={text}
          rows={1}
          maxLength={2000}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={`composer-note-${job.id}`}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
            if (party !== 'admin') broadcastTyping(job.id, party);
          }}
          onPaste={(e) => {
            if (e.clipboardData?.files?.length) {
              e.preventDefault();
              addFiles(e.clipboardData.files);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e);
          }}
        />
        <div className="pt-composer-bar">
          <input ref={fileRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          <button type="button" className="pt-iconbtn" aria-label="Attach photos or a PDF" title="Attach photos or a PDF" disabled={files.length >= 4} onClick={() => fileRef.current?.click()}>
            <ImageIcon size={18} />
          </button>
          {canPropose && (
            <button type="button" className="pt-iconbtn" aria-label="Suggest visit times" title="Suggest visit times" onClick={() => setTimesOpen(true)}>
              <CalendarIcon size={18} />
            </button>
          )}
          <span className="pt-composer-hint pt-hide-sm" aria-hidden="true">Enter to send, Shift+Enter for a new line</span>
          <button type="submit" className="lw-btn lw-btn-primary lw-btn-sm pt-send" aria-busy={sending || undefined} disabled={!text.trim() && !files.length}>
            {sending ? <Spinner /> : <SendIcon size={16} />}
            {t('action.send')}
          </button>
        </div>
      </div>
      <div id={`composer-note-${job.id}`} className={`pt-composer-note ${error ? 'is-error' : preview ? 'is-warn' : ''}`} role={error ? 'alert' : undefined}>
        {error ? (
          <>
            <AlertIcon size={14} />
            <span>
              {error}
              {strikes &&
                (strikes.strikes >= strikes.maxStrikes
                  ? ` That was warning ${strikes.maxStrikes} of ${strikes.maxStrikes}, so our safety team will review your account.`
                  : ` Warning ${strikes.strikes} of ${strikes.maxStrikes}. At ${strikes.maxStrikes}, our safety team reviews the account.`)}
            </span>
          </>
        ) : preview ? (
          <>
            <AlertIcon size={14} />
            <span>This looks like {preview.category === 'Contact Leakage' ? 'contact details' : preview.category === 'Anti-Circumvention' ? 'a link or an off-platform payment' : 'abusive language'} and will be blocked if sent.</span>
          </>
        ) : (
          <>
            <ShieldIcon size={14} />
            <span>
              {contactAllowed(rawState.settings, job)
                ? 'Booking confirmed: contact details can now be shared. Keep payment on Local Workman.'
                : 'Moderated chat. Phone numbers, emails and links unlock once the booking is locked.'}
            </span>
            {text.length > 1700 && <span className="pt-num">, {2000 - text.length} characters left</span>}
          </>
        )}
      </div>
      <VisitTimesDialog open={timesOpen} onClose={() => setTimesOpen(false)} job={job} />
    </form>
  );
}
