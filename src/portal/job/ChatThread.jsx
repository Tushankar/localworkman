// The job room thread (spec §4.2 Real-Time Quote Negotiation Chat).
// Shared by customer, trader and admin. Proposal and counter messages render
// as structured cards; role-specific actions are injected by the caller.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertIcon, CheckIcon, LockIcon, SendIcon, ShieldIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, fmtTime } from '../../utils/time';
import { Spinner } from '../ui';

const dayKey = (iso) => new Date(iso).toDateString();

/**
 * Pair each proposal/counter message with its quoteHistory entry, by order.
 */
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
  if (!isCurrent) {
    status = `Superseded by v${p?.version}`;
    cls = 'is-stale';
  } else if (p.status === 'LOCKED') {
    status = 'Accepted and locked';
    cls = 'is-locked';
  } else if (p.status === 'COUNTERED') status = 'Counter-offer received';
  else if (p.status === 'DECLINED') {
    status = 'Declined';
    cls = 'is-stale';
  } else status = viewer === 'customer' ? 'Awaiting your answer' : 'Awaiting customer';

  return (
    <article className={`pt-proposal ${cls} ${viewer === 'trader' ? 'is-mine' : ''}`} aria-label={`Proposal version ${entry?.version}`}>
      <div className="pt-proposal-head">
        <span>
          {cls === 'is-locked' ? <LockIcon size={14} /> : <ShieldIcon size={14} />}
          {t('chat.proposal')}, v{entry?.version}
        </span>
        <span>{status}</span>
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
  return (
    <article className={`pt-proposal ${isOpen ? '' : 'is-stale'}`} aria-label="Counter-offer">
      <div className="pt-proposal-head">
        <span>{viewer === 'customer' ? 'Your counter-offer' : 'Customer counter-offer'}</span>
        <span>{isOpen ? (viewer === 'customer' ? 'Awaiting trader' : 'Awaiting your answer') : 'Answered'}</span>
      </div>
      <div className="pt-proposal-body">
        <div className="pt-proposal-total">
          <span className="pt-muted">Proposed total</span>
          <strong>{formatGBP(entry?.total)}</strong>
        </div>
        {entry?.note && <p className="pt-proposal-note">{entry.note}</p>}
      </div>
      {isOpen && actions && <div className="pt-proposal-actions">{actions}</div>}
    </article>
  );
}

/**
 * viewer: 'customer' | 'trader' | 'admin'
 * proposalActions / counterActions: nodes rendered on the live card only
 */
export function ChatThread({ job, viewer, proposalActions, counterActions }) {
  const items = useThreadItems(job);
  const endRef = useRef(null);

  useLayoutEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [job.messages.length]);

  let lastDay = null;
  return (
    <div className="pt-thread" role="log" aria-live="polite" aria-label="Conversation" tabIndex={0}>
      {items.map(({ msg, quote, counter }) => {
        const day = dayKey(msg.at);
        const showDay = day !== lastDay;
        lastDay = day;
        const mine = msg.sender === viewer;
        let body;
        if (msg.kind === 'proposal') {
          body = <ProposalCard job={job} entry={quote} viewer={viewer} actions={proposalActions} />;
        } else if (msg.kind === 'counter') {
          body = <CounterCard job={job} entry={counter} viewer={viewer} actions={counterActions} />;
        } else if (msg.kind === 'system' || msg.sender === 'system') {
          body = null;
        } else {
          body = <div className="pt-bubble">{msg.text}</div>;
        }
        return (
          <FragmentWithDay key={msg.id} showDay={showDay} at={msg.at}>
            {body === null ? (
              <div className="pt-sysmsg">
                <CheckIcon size={14} />
                <span>
                  {msg.text} <time dateTime={msg.at}>{fmtTime(msg.at)}</time>
                </span>
              </div>
            ) : (
              <div className={`pt-msg ${mine ? 'is-mine' : ''}`} style={msg.kind !== 'text' ? { maxWidth: 'min(100%, 560px)', width: '100%' } : undefined}>
                <div className="pt-msg-meta">
                  <b>{mine ? 'You' : msg.author}</b>
                  <time dateTime={msg.at}>{fmtTime(msg.at)}</time>
                </div>
                {body}
              </div>
            )}
          </FragmentWithDay>
        );
      })}
      <div ref={endRef} />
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

/** Composer with inline AI-moderation feedback (spec §4.4) */
export function Composer({ job, disabled, disabledReason }) {
  const { t } = useTranslation();
  const { sendJobMessage } = useMarketplace();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const taRef = useRef(null);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = '42px';
    ta.style.height = `${Math.min(160, ta.scrollHeight + 2)}px`;
  }, [text]);

  const submit = (e) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    const res = sendJobMessage.silent(job.id, text);
    setSending(false);
    if (res.ok) {
      setText('');
      setError('');
    } else {
      setError(res.error);
    }
  };

  if (disabled) {
    return (
      <div className="pt-composer">
        <div className="pt-composer-note">
          <LockIcon size={14} /> {disabledReason}
        </div>
      </div>
    );
  }

  return (
    <form className="pt-composer" onSubmit={submit}>
      <div className="pt-composer-row">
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
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={`composer-note-${job.id}`}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e);
          }}
        />
        <button type="submit" className="lw-btn lw-btn-primary" aria-busy={sending || undefined} disabled={!text.trim()}>
          {sending ? <Spinner /> : <SendIcon size={16} />}
          <span className="pt-hide-sm">{t('action.send')}</span>
        </button>
      </div>
      <div id={`composer-note-${job.id}`} className={`pt-composer-note ${error ? 'is-error' : ''}`} role={error ? 'alert' : undefined}>
        {error ? (
          <>
            <AlertIcon size={14} /> {error} A copy has gone to our safety team.
          </>
        ) : (
          <>
            <ShieldIcon size={14} /> Chat is moderated. Phone numbers, emails and links stay hidden until the booking is locked.
          </>
        )}
      </div>
    </form>
  );
}
