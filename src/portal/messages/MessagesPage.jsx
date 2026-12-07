// Messages inbox (customer + trader): every job is a one-to-one conversation.
// List | thread | details, like a professional marketplace inbox.
// The trader portal renders its own look (TraderInbox, from the Trader Portal canvas,
// scoped by the `.tp` page root); the customer inbox markup is unchanged.

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChatIcon,
  ChevronLeftIcon,
  DownloadIcon,
  InboxIcon,
  ListIcon,
  LockIcon,
  PhoneIcon,
  PlusIcon,
  SearchIcon,
  StarFilledIcon,
  XIcon,
} from '../../components/Icons';
import { QUOTABLE_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, unreadCountFor } from '../../services/marketplaceService';
import { downloadJobDossierPDF } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, fmtTime } from '../../utils/time';
import { ChatThread, Composer } from '../job/ChatThread';
import { Avatar, Badge, Dialog, EmptyState, Field, MoneyInput, PageHead, SkeletonRows, StageBadge, useLoad, useUrlState } from '../ui';
import { useStickyColumns } from '../useStickyColumns';
import '../../styles/trader-room.css';

const CLOSED = ['PAID & CLOSED', 'CANCELLED', 'DECLINED'];
const BOOKED = ['SCHEDULED', 'WORK COMPLETED', 'PAID & CLOSED'];

const previewOf = (m, party) => {
  if (!m) return 'No messages yet';
  const who = m.sender === party ? 'You: ' : '';
  if (m.kind === 'proposal') return `${who}Sent a fixed quote`;
  if (m.kind === 'counter') return `${who}Made a counter-offer`;
  if (m.kind === 'times') return `${who}Suggested visit times`;
  if (m.kind === 'system') return m.text;
  if (!m.text && m.attachments?.length) return `${who}Sent ${m.attachments.length === 1 ? 'a file' : `${m.attachments.length} files`}`;
  return `${who}${m.text}`;
};

const sameDay = (iso) => new Date(iso).toDateString() === new Date().toDateString();
const isYesterday = (iso) => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return new Date(iso).toDateString() === d.toDateString();
};

export default function MessagesPage() {
  const { currentUser, myJobs, rawState, markJobRead } = useMarketplace();
  const party = currentUser.role === 'trader' ? 'trader' : 'customer';
  const base = `/${party}/messages`;
  const { id } = useParams();
  const navigate = useNavigate();
  const [q, setQ] = useUrlState('q', '');
  const [filter, setFilter] = useUrlState('show', 'all');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const loading = useLoad('inbox');
  useStickyColumns(); // measures the top bar so the inbox fills exactly the space under it

  const conversations = useMemo(() => {
    const rows = myJobs.map((j) => {
      const last = j.messages[j.messages.length - 1];
      return {
        job: j,
        last,
        lastAt: last?.at || j.updatedAt,
        unread: unreadCountFor(j, party),
        name: party === 'customer' ? j.traderName : j.customer,
      };
    });
    return rows.sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt));
  }, [myJobs, party]);

  const counts = {
    all: conversations.length,
    unread: conversations.filter((c) => c.unread > 0).length,
    active: conversations.filter((c) => !CLOSED.includes(c.job.stage)).length,
    closed: conversations.filter((c) => CLOSED.includes(c.job.stage)).length,
  };

  const visible = conversations.filter((c) => {
    if (filter === 'unread' && !c.unread) return false;
    if (filter === 'active' && CLOSED.includes(c.job.stage)) return false;
    if (filter === 'closed' && !CLOSED.includes(c.job.stage)) return false;
    const s = q.trim().toLowerCase();
    return !s || c.name.toLowerCase().includes(s) || c.job.title.toLowerCase().includes(s) || c.job.id.toLowerCase().includes(s);
  });

  const active = conversations.find((c) => c.job.id === id)?.job || null;

  // Open the most recent conversation on wide screens
  useEffect(() => {
    if (!id && conversations[0] && window.matchMedia('(min-width: 60.01rem)').matches) {
      navigate(`${base}/${conversations[0].job.id}`, { replace: true });
    }
  }, [id, conversations, base, navigate]);

  // Read receipts: mark read on open and whenever new messages arrive while open
  const activeLen = active?.messages.length;
  useEffect(() => {
    if (active) markJobRead.silent(active.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, activeLen]);

  useEffect(() => setDetailsOpen(false), [id]);
  useEffect(() => {
    if (!detailsOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDetailsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailsOpen]);

  const filters = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'unread', label: 'Unread', count: counts.unread },
    { value: 'active', label: 'Active', count: counts.active },
    { value: 'closed', label: 'Closed', count: counts.closed },
  ];

  if (party === 'trader') {
    return (
      <TraderInbox
        id={id}
        base={base}
        q={q}
        setQ={setQ}
        filter={filter}
        setFilter={setFilter}
        filters={filters}
        loading={loading}
        conversations={conversations}
        visible={visible}
        active={active}
        detailsOpen={detailsOpen}
        setDetailsOpen={setDetailsOpen}
        rawState={rawState}
      />
    );
  }

  return (
    <section className={`pt-panel pt-inbox ${active ? 'has-active' : ''} ${detailsOpen ? 'is-details-open' : ''}`} aria-label="Messages">
      <div className="pt-inbox-list">
        <div className="pt-inbox-head">
          <div className="pt-inbox-title">
            <h1>Messages</h1>
            {party === 'customer' && (
              <Link to="/request-quote" className="lw-btn lw-btn-outline lw-btn-sm">
                <PlusIcon size={14} /> New request
              </Link>
            )}
          </div>
          <div className="pt-search">
            <SearchIcon size={16} />
            <label htmlFor="inbox-q" className="visually-hidden">
              Search conversations
            </label>
            <input id="inbox-q" className="lw-input" type="search" placeholder="Search by name, job or reference" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="pt-chips" role="group" aria-label="Filter conversations">
            {filters.map((f) => (
              <button key={f.value} type="button" className="pt-chip" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
                {f.label}
                {f.count > 0 && <span className="pt-chip-count">{f.count}</span>}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <SkeletonRows rows={6} />
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={InboxIcon}
            title="No conversations yet"
            text={party === 'customer' ? 'Each quote request opens a private chat with the trader.' : 'When a customer requests a quote, the conversation appears here.'}
            action={
              party === 'customer' ? (
                <Link to="/request-quote" className="lw-btn lw-btn-primary">
                  Request a quote
                </Link>
              ) : (
                <Link to="/trader/storefront" className="lw-btn lw-btn-outline">
                  Improve your storefront
                </Link>
              )
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState icon={SearchIcon} title="No matching conversations" text="Try another name or clear the filter." />
        ) : (
          <ul className="pt-inbox-items">
            {visible.map((c) => (
              <li key={c.job.id}>
                <Link
                  to={`${base}/${c.job.id}${q || filter !== 'all' ? `?${new URLSearchParams({ ...(q ? { q } : {}), ...(filter !== 'all' ? { show: filter } : {}) })}` : ''}`}
                  className={`pt-conv ${c.unread ? 'is-unread' : ''}`}
                  aria-current={c.job.id === id ? 'page' : undefined}
                >
                  <Avatar name={c.name} />
                  <span className="pt-conv-main">
                    <span className="pt-conv-top">
                      <span className="pt-conv-name">{c.name}</span>
                      <time dateTime={c.lastAt}>{sameDay(c.lastAt) ? fmtTime(c.lastAt) : fmtDate(c.lastAt)}</time>
                    </span>
                    <span className="pt-conv-job">{c.job.title}</span>
                    <span className="pt-conv-bottom">
                      <span className="pt-conv-preview">{previewOf(c.last, party)}</span>
                      {c.unread > 0 && (
                        <span className="pt-unread-count">
                          {c.unread}
                          <span className="visually-hidden"> unread</span>
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-inbox-thread">
        {active ? (
          <ThreadPane job={active} party={party} base={base} onToggleDetails={() => setDetailsOpen((o) => !o)} detailsOpen={detailsOpen} />
        ) : (
          !loading &&
          conversations.length > 0 && <EmptyState icon={ChatIcon} title="Choose a conversation" text="Pick a conversation on the left to read and reply." />
        )}
      </div>

      {active && detailsOpen && <DetailsPane job={active} party={party} rawState={rawState} onClose={() => setDetailsOpen(false)} />}
    </section>
  );
}

function ThreadPane({ job, party, base, onToggleDetails, detailsOpen }) {
  const other = party === 'customer' ? job.traderName : job.customer;
  const closed = ['CANCELLED', 'DECLINED'].includes(job.stage);
  return (
    <>
      <div className="pt-thread-head">
        <Link to={base} className="pt-iconbtn pt-inbox-back" aria-label="Back to conversations">
          <ChevronLeftIcon size={18} />
        </Link>
        <Avatar name={other} />
        <div className="pt-thread-head-main">
          <strong>{other}</strong>
          <span>
            {job.title}, {job.id}
          </span>
        </div>
        <span className="pt-hide-sm">
          <StageBadge stage={job.stage} />
        </span>
        <Link to={`/${party}/jobs/${job.id}`} className="lw-btn lw-btn-outline lw-btn-sm pt-hide-sm">
          Open job
        </Link>
        <button type="button" className="lw-btn lw-btn-sm pt-btn-ghost pt-details-toggle" aria-expanded={detailsOpen} aria-controls="inbox-details" onClick={onToggleDetails}>
          <ListIcon size={16} />
          <span className="pt-hide-sm">Job details</span>
          <span className="visually-hidden"> for {job.id}</span>
        </button>
      </div>
      <ChatThread job={job} viewer={party} proposalActions={party === 'customer' ? <CustomerQuoteActions job={job} /> : null} counterActions={party === 'trader' ? <TraderCounterActions job={job} /> : null} />
      <Composer job={job} viewer={party} disabled={closed} disabledReason={`This job was ${job.stage.toLowerCase()}, so the conversation is read-only.`} />
    </>
  );
}

// ---------- trader inbox (Trader Portal canvas: Messages) ----------

function TraderInbox({ id, base, q, setQ, filter, setFilter, filters, loading, conversations, visible, active, detailsOpen, setDetailsOpen, rawState }) {
  const party = 'trader';
  const linkQuery = q || filter !== 'all' ? `?${new URLSearchParams({ ...(q ? { q } : {}), ...(filter !== 'all' ? { show: filter } : {}) })}` : '';
  return (
    <div className="tp tm-page">
      <PageHead title="Messages" description="One thread per job. Contact details stay hidden until a job is booked." />
      <section className={`pt-panel pt-inbox tm-inbox ${active ? 'has-active' : ''} ${detailsOpen ? 'is-details-open' : ''}`} aria-label="Inbox">
        <div className="pt-inbox-list">
          <div className="tm-list-head">
            <div className="pt-search">
              <SearchIcon size={16} />
              <label htmlFor="inbox-q" className="visually-hidden">
                Search conversations
              </label>
              <input id="inbox-q" className="lw-input" type="search" placeholder="Customer, job or reference" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="pt-seg" role="group" aria-label="Show">
              {filters.map((f) => (
                <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
                  {f.label}
                  {f.value === 'unread' && f.count > 0 && <span className="tm-count">{f.count}</span>}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <SkeletonRows rows={6} />
          ) : conversations.length === 0 ? (
            <EmptyState
              icon={InboxIcon}
              title="No conversations yet"
              text="When a customer requests a quote, the conversation appears here."
              action={
                <Link to="/trader/storefront" className="lw-btn lw-btn-outline">
                  Improve your storefront
                </Link>
              }
            />
          ) : visible.length === 0 ? (
            <EmptyState icon={SearchIcon} title="No matching conversations" text="Try another name or clear the filter." />
          ) : (
            <ul className="tu-threads">
              {visible.map((c) => (
                <li key={c.job.id}>
                  <Link to={`${base}/${c.job.id}${linkQuery}`} className={`tu-thread${c.unread ? ' is-unread' : ''}`} aria-current={c.job.id === id ? 'page' : undefined}>
                    <Avatar name={c.name} />
                    <span className="tm-thread-main">
                      <span className="tu-thread-who">{c.name}</span>
                      <span className="tu-thread-job">{c.job.title}</span>
                    </span>
                    <span className="tm-thread-end">
                      <time className="tu-thread-when" dateTime={c.lastAt}>
                        {sameDay(c.lastAt) ? fmtTime(c.lastAt) : isYesterday(c.lastAt) ? 'Yesterday' : fmtDate(c.lastAt)}
                      </time>
                      {c.unread > 0 && (
                        <span className="tu-unread">
                          {c.unread}
                          <span className="visually-hidden"> unread</span>
                        </span>
                      )}
                    </span>
                    <span className="tu-thread-last">{previewOf(c.last, party)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="pt-inbox-thread tu-chat">
          {active ? (
            <TraderThreadPane job={active} base={base} onToggleDetails={() => setDetailsOpen((o) => !o)} detailsOpen={detailsOpen} />
          ) : (
            !loading && conversations.length > 0 && <EmptyState icon={ChatIcon} title="Choose a conversation" text="Pick a conversation on the left to read and reply." />
          )}
        </div>

        {active && detailsOpen && <DetailsPane job={active} party={party} rawState={rawState} onClose={() => setDetailsOpen(false)} />}
      </section>
    </div>
  );
}

function TraderThreadPane({ job, base, onToggleDetails, detailsOpen }) {
  const closed = ['CANCELLED', 'DECLINED'].includes(job.stage);
  return (
    <>
      <div className="tm-thread-head">
        <Link to={base} className="pt-iconbtn pt-inbox-back" aria-label="Back to conversations">
          <ChevronLeftIcon size={18} />
        </Link>
        <div className="tm-thread-t">
          <div className="tu-row">
            <h2>{job.customer}</h2>
            <StageBadge stage={job.stage} />
          </div>
          <span className="tu-small tu-muted">
            {job.title}, {job.id}
            {job.postcode ? `, ${job.postcode}` : ''}
          </span>
        </div>
        <div className="tm-thread-actions">
          <button type="button" className="lw-btn lw-btn-sm tu-btn-quiet pt-details-toggle" aria-expanded={detailsOpen} aria-controls="inbox-details" onClick={onToggleDetails}>
            <ListIcon size={16} />
            <span className="pt-hide-sm">Details</span>
            <span className="visually-hidden"> for {job.id}</span>
          </button>
          <Link to={`/trader/jobs/${job.id}`} className="lw-btn lw-btn-outline lw-btn-sm">
            Open job room
          </Link>
        </div>
      </div>
      <ChatThread
        job={job}
        viewer="trader"
        variant="trader"
        intro="Moderated conversation. Keep payments and contact details on Local Workman so you stay covered."
        counterActions={<TraderCounterActions job={job} />}
      />
      <Composer job={job} viewer="trader" variant="trader" sendTone="primary" disabled={closed} disabledReason={`This job was ${job.stage.toLowerCase()}, so the conversation is read-only.`} />
    </>
  );
}

// ---------- negotiation actions inside the inbox ----------

function CustomerQuoteActions({ job }) {
  const { acceptQuote, counterOffer, declineQuote } = useMarketplace();
  const [dialog, setDialog] = useState(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const p = job.proposal;
  if (!p || p.status !== 'SENT') return null;
  const close = () => {
    setDialog(null);
    setError('');
  };
  return (
    <>
      <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" onClick={() => setDialog('accept')}>
        Accept and lock
      </button>
      <button
        type="button"
        className="lw-btn lw-btn-outline lw-btn-sm"
        onClick={() => {
          setAmount(String(Math.round(p.total * 0.9)));
          setNote('');
          setDialog('counter');
        }}
      >
        Counter-offer
      </button>
      <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => setDialog('decline')}>
        Decline
      </button>

      <Dialog
        open={dialog === 'accept'}
        onClose={close}
        title={`Lock ${formatGBP(p.total)} with ${job.traderName}?`}
        description="This books the job at a fixed price. You pay with Klarna only after the work is done."
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
              Not yet
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => {
                const res = acceptQuote.silent(job.id);
                if (res.ok) close();
                else setError(res.error);
              }}
            >
              Accept and lock
            </button>
          </>
        }
      >
        <dl className="pt-dl">
          <dt>Fixed total</dt>
          <dd className="pt-num">{formatGBP(p.total)} inc. VAT</dd>
          <dt>Arrival</dt>
          <dd>{p.arrival}</dd>
          {p.notes && (
            <>
              <dt>Includes</dt>
              <dd>{p.notes}</dd>
            </>
          )}
        </dl>
        {error && <p className="pt-help is-error" role="alert">{error}</p>}
      </Dialog>

      <Dialog
        open={dialog === 'counter'}
        onClose={close}
        title="Make a counter-offer"
        description={`The current quote is ${formatGBP(p.total)}. Offer a lower total; the trader can accept or keep their price.`}
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => {
                const res = counterOffer.silent(job.id, { amount, note });
                if (res.ok) close();
                else setError(res.error);
              }}
            >
              Send counter-offer
            </button>
          </>
        }
      >
        <div className="pt-form">
          <Field label="Your total, inc. VAT" htmlFor="ib-counter" error={error}>
            {(a) => <MoneyInput {...a} id="ib-counter" value={amount} onChange={setAmount} max={p.total} />}
          </Field>
          <Field label="Note to the trader" optional htmlFor="ib-note">
            {(a) => <textarea {...a} className="lw-textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="I have two more jobs if this works" />}
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={dialog === 'decline'}
        onClose={close}
        title="Decline this quote?"
        description="The trader can still send a revised quote in this chat."
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
              Keep it
            </button>
            <button
              type="button"
              className="lw-btn pt-btn-danger"
              onClick={() => {
                declineQuote(job.id);
                close();
              }}
            >
              Decline quote
            </button>
          </>
        }
      />
    </>
  );
}

function TraderCounterActions({ job }) {
  const { respondToCounter } = useMarketplace();
  const c = job.proposal?.counter;
  if (!c) return null;
  return (
    <>
      <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => respondToCounter(job.id, true)}>
        Accept {formatGBP(c.amount)}
      </button>
      <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={() => respondToCounter(job.id, false)}>
        Keep {formatGBP(job.proposal.total)}
      </button>
    </>
  );
}

// ---------- details ----------

function DetailsPane({ job, party, rawState, onClose }) {
  const trader = rawState.traders.find((t) => t.id === job.traderId);
  const customer = rawState.users.find((u) => u.id === job.customerId);
  const engineer = job.assignedTo ? rawState.users.find((u) => u.id === job.assignedTo) : null;
  const booked = BOOKED.includes(job.stage);
  const contactOpen = booked && rawState.settings.moderation.allowContactAfterBooking;
  const p = job.proposal;

  return (
    <aside className="pt-inbox-details" id="inbox-details" aria-label="Job details">
      <div className="pt-inbox-details-head">
        <h2>Job details</h2>
        <button type="button" className="pt-iconbtn" aria-label="Close job details" onClick={onClose}>
          <XIcon size={18} />
        </button>
      </div>
      <section>
        <h2>{party === 'customer' ? 'Trader' : 'Customer'}</h2>
        {party === 'customer' && trader ? (
          <>
            <Link to={`/trader-profile?id=${trader.id}`} className="pt-link">
              {trader.name}
            </Link>
            <div className="pt-row pt-small">
              {trader.verified && <Badge tone="ok">Verified</Badge>}
              <Badge>{ACCOUNT_TYPES[trader.accountType] || 'Trader'}</Badge>
              {trader.reviews > 0 && (
                <span className="pt-inline-note pt-muted">
                  <StarFilledIcon size={12} /> {trader.rating.toFixed(2)} ({trader.reviews})
                </span>
              )}
            </div>
            {engineer && <span className="pt-small pt-muted">Your engineer: {engineer.name}</span>}
          </>
        ) : (
          <>
            <span className="pt-strong">{job.customer}</span>
            {customer?.joined && <span className="pt-small pt-muted">Member since {fmtDate(customer.joined)}</span>}
          </>
        )}
      </section>

      <section>
        <h2>Contact details</h2>
        {contactOpen ? (
          <div className="pt-stack pt-stack--xs">
            <span className="pt-inline-note">
              <PhoneIcon size={14} /> {party === 'customer' ? trader?.phone : customer?.phone || 'Not provided'}
            </span>
            {party === 'trader' && <span className="pt-small">{job.address}, {job.postcode}</span>}
          </div>
        ) : (
          <div className="pt-contact-lock">
            <LockIcon size={14} />
            <span>Phone numbers and the full address are shared once a quote is accepted. Until then, keep talking here.</span>
          </div>
        )}
      </section>

      <section>
        <h2>The job</h2>
        <dl className="pt-dl pt-small">
          <dt>Reference</dt>
          <dd>{job.id}</dd>
          <dt>Trade</dt>
          <dd>{job.category}</dd>
          <dt>Area</dt>
          <dd>{job.postcode || 'Not given'}</dd>
          <dt>Urgency</dt>
          <dd>{job.urgency}</dd>
          <dt>Preferred time</dt>
          <dd>{job.preferredWindow}</dd>
          {job.siteVisit && (
            <>
              <dt>Site visit</dt>
              <dd>{new Date(job.siteVisit.at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</dd>
            </>
          )}
        </dl>
        {job.photos?.length > 0 && (
          <div className="pt-thumbs">
            {job.photos.map((src, i) => (
              <a key={i} className="pt-thumb" href={typeof src === 'string' ? src : src.dataUrl} target="_blank" rel="noreferrer" aria-label={`Open job photo ${i + 1}`}>
                <img src={typeof src === 'string' ? src : src.dataUrl} alt="" width="88" height="88" />
              </a>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2>Price</h2>
        {p ? (
          <dl className="pt-dl pt-small">
            <dt>{p.status === 'LOCKED' ? 'Agreed total' : 'Latest quote'}</dt>
            <dd className="pt-num">{formatGBP(p.total)}</dd>
            <dt>Status</dt>
            <dd>{p.status === 'LOCKED' ? 'Locked' : p.status === 'COUNTERED' ? 'Counter-offer open' : p.status === 'DECLINED' ? 'Declined' : 'Awaiting answer'}</dd>
            <dt>Versions</dt>
            <dd>{p.version}</dd>
          </dl>
        ) : (
          <p className="pt-inline-note pt-small pt-muted">
            {party === 'trader' ? 'No quote sent yet.' : 'Waiting for a fixed quote.'}
          </p>
        )}
        <Link to={`/${party}/jobs/${job.id}`} className="lw-btn lw-btn-outline lw-btn-sm">
          {party === 'trader' && QUOTABLE_STAGES.includes(job.stage) ? (p ? 'Revise quote' : 'Send a quote') : 'Open job room'}
        </Link>
      </section>

      <section>
        <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm pt-btn-block" style={{ justifyContent: 'flex-start' }} onClick={() => downloadJobDossierPDF(job)}>
          <DownloadIcon size={14} /> Transcript PDF
        </button>
      </section>
    </aside>
  );
}
