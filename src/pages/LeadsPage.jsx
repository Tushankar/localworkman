import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import { CheckIcon, SearchIcon, XIcon } from '../components/Icons';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import { Dialog } from '../portal/ui';
import {
  budgetBand,
  canManageBusiness,
  hasTraderPermission,
  LEAD_MAX_BUYERS,
  LEAD_PRICE_BANDS,
  LEAD_TOPUPS,
  leadBuyersOf,
  leadIsOpen,
  leadPriceFor,
  leadWalletOf,
  traderOwnsLead,
} from '../services/marketplaceService';
import '../styles/leads.css';
import { formatGBP } from '../utils/formatters';
import { timeAgo } from '../utils/time';

const gbp = (n) => formatGBP(n).replace(/\.00$/, '');
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// How long the card's unlock sequence runs before it settles into the bought state
const UNLOCK_MS = 1600;

// The board's four columns, by how soon the homeowner needs someone
const COLUMNS = [
  { key: 'emergency', name: 'Emergency', hint: 'Within 2 hours', tone: 'is-hot', test: /^emergency/i },
  { key: 'urgent', name: 'Today', hint: 'Same day', tone: 'is-warm', test: /^urgent/i },
  { key: 'standard', name: '2 to 3 days', hint: 'This week', tone: '', test: /^standard/i },
  { key: 'planned', name: 'Planned', hint: 'Flexible start', tone: '', test: /^planned/i },
];
const BUDGETS = [
  { value: 'all', label: 'Any budget' },
  { value: 'small', label: 'Under £750', test: (v) => v < 750 },
  { value: 'mid', label: '£750 to £5,000', test: (v) => v >= 750 && v <= 5000 },
  { value: 'large', label: 'Over £5,000', test: (v) => v > 5000 },
];
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'value', label: 'Highest job value' },
  { value: 'price', label: 'Lowest lead price' },
  { value: 'spots', label: 'Most spots left' },
];

const columnOf = (lead) => COLUMNS.find((c) => c.test.test(lead.urgency || '')) || COLUMNS[3];
const maxOf = (l) => l.maxBuyers || LEAD_MAX_BUYERS;
const spotsLeft = (l) => maxOf(l) - leadBuyersOf(l).length;
const postedLabel = (iso) => {
  const ago = timeAgo(iso);
  return ago === 'Just now' || ago === 'Yesterday' ? ago.toLowerCase() : ago;
};
// Columns stick this far below the top of the window (under the sticky site header)
const STICK_TOP = 80;

// ---------- pieces ----------

function LockGlyph() {
  return (
    <svg className="ld-lockglyph" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path className="ld-lockglyph-shackle" d="M7 11V7a5 5 0 0 1 10 0v4" />
      <rect className="ld-lockglyph-body" x="4" y="11" width="16" height="10" rx="2" />
    </svg>
  );
}

function Spots({ lead }) {
  const max = maxOf(lead);
  const taken = leadBuyersOf(lead).length;
  return (
    <span className="ld-spots" title={`${taken} of ${max} traders have bought this lead`}>
      <span className="ld-spots-bar" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={i < taken ? 'is-taken' : ''} style={{ '--i': i }} />
        ))}
      </span>
      <span>{taken >= max ? 'Fully taken' : `${max - taken} of ${max} spots left`}</span>
    </span>
  );
}

/**
 * The customer's contact, frosted until the lead is bought. The frosted lines are stand-in text,
 * never the real name blurred, so nothing private is in the page before purchase.
 * Unlocking: the chip's lock opens and fades, the frost clears, the real details sharpen in.
 */
function ContactFrost({ lead, state }) {
  const unlocked = state !== 'locked';
  const frosted = state !== 'unlocked';
  return (
    <div className={`ld-frost is-${state}`}>
      {frosted && (
        <div className="ld-frost-decoy" aria-hidden="true">
          <span className="ld-frost-name">Firstname Surname</span>
          <span>00 Street Name, {lead.district} 0XX</span>
        </div>
      )}
      {unlocked && (
        <div className="ld-frost-real">
          <strong>{lead.customer}</strong>
          {/* Keep the postcode on one line */}
          <span>{[lead.address, String(lead.postcode || '').replace(' ', ' ')].filter(Boolean).join(', ')}</span>
        </div>
      )}
      {frosted && (
        <span className="ld-frost-chip" aria-hidden={unlocked || undefined}>
          <LockGlyph />
          Buy to view
        </span>
      )}
      {!unlocked && <span className="visually-hidden">Customer name and address are shown after you buy this lead.</span>}
    </div>
  );
}

function LeadCard({ lead, ctx, s, unlocking }) {
  const id = `ld-c-${lead.id}`;
  const vaultState = s.owned ? (unlocking ? 'unlocking' : 'unlocked') : 'locked';

  let action = null;
  if (ctx.role === 'trader' && s.owned) {
    action = (
      <Link to={s.jobId ? `/trader/jobs/${s.jobId}` : '/trader/leads'} className="lw-btn lw-btn-outline">
        Open job room
      </Link>
    );
  } else if (!s.open) {
    action = (
      <button type="button" className="lw-btn lw-btn-outline" disabled>
        Fully taken
      </button>
    );
  } else if (ctx.role === 'trader') {
    action = (
      <button type="button" className="lw-btn lw-btn-primary ld-buy-btn" onClick={() => ctx.onBuy(lead)} disabled={!ctx.canBuy}>
        <LockGlyph /> Buy for {gbp(s.price)}
      </button>
    );
  } else if (s.isMine) {
    action = (
      <Link to="/customer/jobs" className="lw-btn lw-btn-outline">
        View my request
      </Link>
    );
  } else if (ctx.role !== 'admin') {
    action = (
      <Link to={ROUTES.SIGNUP_TRADER} className="lw-btn lw-btn-primary">
        Join to buy for {gbp(s.price)}
      </Link>
    );
  }

  return (
    <article
      id={`lead-${lead.id}`}
      className={`ld-card ${!s.open && !s.owned ? 'is-full' : ''} ${s.owned ? 'is-owned' : ''} ${unlocking ? 'is-unlocking' : ''}`}
      aria-labelledby={id}
    >
      <div className="ld-card-top">
        <span>{lead.category}</span>
        {s.owned ? (
          <span className="ld-card-price is-paid">Bought</span>
        ) : (
          <span className="ld-card-price">
            <strong>{gbp(s.price)}</strong>
            <small>per lead</small>
          </span>
        )}
      </div>
      <h3 className="ld-card-title" id={id}>
        {lead.title}
      </h3>
      <dl className="ld-card-facts">
        <dt>Area</dt>
        <dd>
          {lead.district}, {lead.area}
        </dd>
        <dt>Budget</dt>
        <dd>{budgetBand(lead.estValue)}</dd>
        <dt>Posted</dt>
        <dd className="ld-muted">
          {postedLabel(lead.postedAt)}
          {lead.photos > 0 && `, ${lead.photos} photo${lead.photos === 1 ? '' : 's'}`}
        </dd>
      </dl>
      <p className="ld-card-desc">{lead.description}</p>
      {!s.isMine && <ContactFrost lead={lead} state={vaultState} />}
      <Spots lead={lead} />
      {action}
    </article>
  );
}

function TopUps({ onTopUp, busy }) {
  return (
    <ul className="ld-topups">
      {LEAD_TOPUPS.map((p) => (
        <li key={p.amount}>
          <button type="button" className={`ld-topup ${p.popular ? 'is-popular' : ''}`} onClick={() => onTopUp(p.amount)} disabled={busy}>
            <span className="ld-topup-amt">{gbp(p.amount)}</span>
            <span className="ld-topup-bonus">{p.bonus ? `+${gbp(p.bonus)} free` : 'No bonus'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Confirm the price. On success the dialog closes and the card plays the unlock. */
function BuyDialog({ state, wallet, canTopUp, onClose, onConfirm, onTopUp }) {
  const lead = state?.lead;
  if (!lead) return <Dialog open={false} onClose={onClose} />;
  const price = leadPriceFor(lead);
  const { phase, error, needsTopUp } = state;
  const short = wallet < price;
  const busy = phase === 'buying';

  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title="Buy this lead"
      description={lead.title}
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={onConfirm} disabled={short || busy} aria-busy={busy || undefined}>
            {busy ? 'Buying…' : `Buy for ${gbp(price)}`}
          </button>
        </>
      }
    >
      <div className="ld-buy">
        <dl className="ld-summary">
          <dt>Lead price</dt>
          <dd>{gbp(price)}</dd>
          <dt>Lead credit</dt>
          <dd>{gbp(wallet)}</dd>
          <dt>Credit after</dt>
          <dd className={short ? 'is-short' : ''}>{short ? 'Not enough credit' : gbp(wallet - price)}</dd>
        </dl>
        <ul className="ld-gets">
          <li>
            <CheckIcon size={14} /> Customer name and full address
          </li>
          <li>
            <CheckIcon size={14} /> A private job room to chat and send your quote
          </li>
          <li>
            <CheckIcon size={14} /> No more than {LEAD_MAX_BUYERS} traders can buy this lead
          </li>
        </ul>
        {error && (
          <p className="pt-help is-error" role="alert">
            {error}
          </p>
        )}
        {(short || needsTopUp) &&
          (canTopUp ? (
            <div className="ld-dialog-topup">
              <span className="filter-title">Top up with your card on file</span>
              <TopUps onTopUp={onTopUp} busy={busy} />
            </div>
          ) : (
            <p className="pt-help is-error">Ask your account owner or admin to top up lead credit.</p>
          ))}
      </div>
    </Dialog>
  );
}

// ---------- page ----------

export default function LeadsPage() {
  const { rawState, currentUser, myTrader, buyLead, topUpLeads, showToast } = useMarketplace();
  const isTrader = currentUser?.role === 'trader' && !!myTrader;
  const canBuy = isTrader && hasTraderPermission(currentUser, 'leads');
  const canTopUp = isTrader && canManageBusiness(currentUser);
  const wallet = isTrader ? leadWalletOf(myTrader) : 0;

  const allLeads = useMemo(() => [...(rawState.leads || [])].sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt)), [rawState.leads]);
  // Leads sent straight to this trader are already in their CRM, so they are not for sale to them
  const board = useMemo(() => (isTrader ? allLeads.filter((l) => l.directTraderId !== myTrader.id) : allLeads), [allLeads, isTrader, myTrader]);
  const categories = useMemo(() => [...new Set(board.map((l) => l.category))].sort(), [board]);

  const [q, setQ] = useState('');
  const [trades, setTrades] = useState(() => (isTrader && myTrader?.category ? [myTrader.category] : []));
  const [budget, setBudget] = useState('all');
  const [showTaken, setShowTaken] = useState(false);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [buying, setBuying] = useState(null);
  const [topping, setTopping] = useState(false);
  const [unlockingId, setUnlockingId] = useState(null);
  const unlockTimer = useRef(0);
  useEffect(() => () => clearTimeout(unlockTimer.current), []);

  // Each column sticks as you scroll: a short one right under the header, a tall one once its
  // last card is in view. Columns of different heights then glide at different speeds instead
  // of leaving empty space below the short ones.
  const boardRef = useRef(null);
  useEffect(() => {
    const boardEl = boardRef.current;
    if (!boardEl) return undefined;
    const place = () => {
      const vh = window.innerHeight;
      boardEl.querySelectorAll('.ld-col').forEach((col) => {
        col.style.setProperty('--ld-stick', `${Math.min(STICK_TOP, vh - col.offsetHeight - 16)}px`);
      });
    };
    place();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    boardEl.querySelectorAll('.ld-col').forEach((col) => ro?.observe(col));
    window.addEventListener('resize', place);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', place);
    };
  });

  const ownedJob = useMemo(() => {
    const map = {};
    if (!isTrader) return map;
    rawState.jobs.forEach((j) => {
      if (j.traderId === myTrader.id && j.leadId) map[j.leadId] = j.id;
    });
    return map;
  }, [isTrader, rawState.jobs, myTrader]);

  const statusOf = (l) => ({
    price: leadPriceFor(l),
    open: leadIsOpen(l),
    owned: isTrader && (!!ownedJob[l.id] || traderOwnsLead(l, myTrader.id)),
    jobId: ownedJob[l.id],
    isMine: currentUser?.role === 'customer' && currentUser.id === l.customerId,
  });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const b = BUDGETS.find((x) => x.value === budget);
    const owned = (l) => isTrader && (!!ownedJob[l.id] || traderOwnsLead(l, myTrader.id));
    let out = board.filter((l) => {
      if (!showTaken && !leadIsOpen(l) && !owned(l)) return false;
      if (trades.length && !trades.includes(l.category)) return false;
      if (b?.test && !b.test(l.estValue)) return false;
      if (photosOnly && !l.photos) return false;
      if (s && ![l.title, l.description, l.category, l.district, l.area].some((x) => String(x || '').toLowerCase().includes(s))) return false;
      return true;
    });
    if (sort === 'value') out = [...out].sort((a, c) => c.estValue - a.estValue);
    if (sort === 'price') out = [...out].sort((a, c) => leadPriceFor(a) - leadPriceFor(c));
    if (sort === 'spots') out = [...out].sort((a, c) => spotsLeft(c) - spotsLeft(a));
    return out;
  }, [board, q, trades, budget, showTaken, photosOnly, sort, ownedJob, isTrader, myTrader]);

  const columns = COLUMNS.map((c) => ({ ...c, leads: list.filter((l) => columnOf(l).key === c.key) }));
  const activeCount = (q ? 1 : 0) + trades.length + (budget !== 'all' ? 1 : 0) + (showTaken ? 1 : 0) + (photosOnly ? 1 : 0);
  const reset = () => {
    setQ('');
    setTrades([]);
    setBudget('all');
    setShowTaken(false);
    setPhotosOnly(false);
  };
  const myTradeOn = isTrader && trades.length === 1 && trades[0] === myTrader.category;

  const confirmBuy = () => {
    if (!buying) return;
    const leadId = buying.lead.id;
    setBuying((u) => ({ ...u, phase: 'buying', error: null }));
    const res = buyLead.silent(leadId);
    if (!res.ok) {
      setBuying((u) => ({ ...u, phase: 'confirm', error: res.error, needsTopUp: !!res.needsTopUp }));
      return;
    }
    // Close the dialog and let the card itself show what the money unlocked
    setBuying(null);
    showToast(`Lead bought. ${res.result.job.customer}'s details are unlocked.`);
    if (reducedMotion()) return;
    setUnlockingId(leadId);
    requestAnimationFrame(() => document.getElementById(`lead-${leadId}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    clearTimeout(unlockTimer.current);
    unlockTimer.current = setTimeout(() => setUnlockingId(null), UNLOCK_MS);
  };
  const doTopUp = (amount) => {
    setTopping(true);
    const res = topUpLeads(amount);
    setTopping(false);
    if (res.ok) {
      showToast(`Added ${gbp(res.result.credit)} lead credit`);
      setBuying((u) => (u ? { ...u, error: null, needsTopUp: false } : u));
    }
  };

  const ctx = { role: currentUser?.role || 'guest', canBuy, onBuy: (lead) => setBuying({ lead, phase: 'confirm' }) };
  const openCount = board.filter(leadIsOpen).length;
  const tradeLabel = trades.length === 1 ? trades[0] : trades.length > 1 ? `${trades.length} trades` : 'All trades';

  return (
    <PublicInnerLayout
      showStrip
      stripText="Homeowners post jobs free. Traders pay only for the leads they buy, from £4."
      stripLinkText="See Trade Pro pricing"
      stripLinkTo={ROUTES.PRICING}
    >
      <div className="lw-search-page ld-page">
        <section className="lw-page-hero lw-search-hero">
          <div className="lw-search-hero-fx" aria-hidden="true">
            <div className="lw-hero-grid-lines">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <div className="lw-container lw-search-hero-inner">
            <nav className="lw-crumbs" aria-label="Breadcrumb">
              <Link to={ROUTES.HOME}>Home</Link>
              <span aria-hidden="true">/</span>
              <Link to={ROUTES.LEADS}>Leads</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{tradeLabel}</span>
            </nav>

            <div className="lw-search-header-row">
              <div className="lw-search-hero-copy">
                <h1 className="lw-hero-h1 lw-search-title">Customer leads</h1>
                <p className="lw-hero-lead lw-search-sub">
                  {openCount} open {openCount === 1 ? 'lead' : 'leads'}, sorted by how soon the homeowner needs someone. Read every job free and pay only for the ones you buy.
                </p>
              </div>

              {isTrader ? (
                <section className="ld-credit" aria-labelledby="ld-credit-h">
                  <div>
                    <h2 id="ld-credit-h">Lead credit</h2>
                    <span className="ld-credit-amt">{gbp(wallet)}</span>
                  </div>
                  {canTopUp ? (
                    <details className="ld-credit-topup">
                      <summary className="lw-btn lw-btn-outline">Top up</summary>
                      <div className="ld-credit-pop">
                        <span className="filter-title">Pay with your card on file</span>
                        <TopUps onTopUp={doTopUp} busy={topping} />
                      </div>
                    </details>
                  ) : (
                    <span className="ld-credit-note">Your owner tops up credit</span>
                  )}
                </section>
              ) : (
                <Link to={currentUser?.role === 'customer' ? ROUTES.REQUEST_QUOTE : ROUTES.SIGNUP_TRADER} className="lw-btn lw-btn-primary">
                  {currentUser?.role === 'customer' ? 'Post a job free' : 'Join as a trader'}
                </Link>
              )}
            </div>

            <div className="ld-filterbar" role="search">
              <label className="visually-hidden" htmlFor="leadSearch">
                Job or postcode
              </label>
              <div className="lw-input-icon">
                <SearchIcon size={16} />
                <input id="leadSearch" type="text" className="lw-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. boiler, NW1" autoComplete="off" />
                {q && (
                  <button type="button" className="lw-input-clear" aria-label="Clear search" onClick={() => setQ('')}>
                    <XIcon size={14} />
                  </button>
                )}
              </div>
              <CustomSelect
                id="leadTrade"
                ariaLabel="Trade"
                value={trades.length === 1 ? trades[0] : 'all'}
                onChange={(v) => setTrades(v === 'all' ? [] : [v])}
                options={[{ value: 'all', label: 'All trades' }, ...categories.map((c) => ({ value: c, label: c }))]}
              />
              <CustomSelect id="leadBudget" ariaLabel="Job budget" value={budget} onChange={setBudget} options={BUDGETS.map(({ value, label }) => ({ value, label }))} />
              <CustomSelect id="leadSort" ariaLabel="Sort leads" value={sort} onChange={setSort} options={SORTS} />
            </div>

            <div className="lw-quick-filters" role="group" aria-label="Quick filters">
              {isTrader && myTrader.category && (
                <button type="button" className={`lw-chip ${myTradeOn ? 'is-on' : ''}`} aria-pressed={myTradeOn} onClick={() => setTrades(myTradeOn ? [] : [myTrader.category])}>
                  My trade
                </button>
              )}
              <button type="button" className={`lw-chip ${photosOnly ? 'is-on' : ''}`} aria-pressed={photosOnly} onClick={() => setPhotosOnly((v) => !v)}>
                With photos
              </button>
              <button type="button" className={`lw-chip ${showTaken ? 'is-on' : ''}`} aria-pressed={showTaken} onClick={() => setShowTaken((v) => !v)}>
                Show fully taken
              </button>
              {activeCount > 0 && (
                <button type="button" className="lw-active-clear" onClick={reset}>
                  Clear all
                </button>
              )}
            </div>
          </div>
        </section>

        <main className="lw-container ld-main">
          {list.length ? (
            <div className="ld-board" ref={boardRef}>
              {columns.map((c) => (
                <section key={c.key} className="ld-col" aria-labelledby={`ld-col-${c.key}`}>
                  <header className="ld-col-head">
                    <div>
                      <h2 id={`ld-col-${c.key}`} className={c.tone}>
                        {c.name}
                      </h2>
                      <p>{c.hint}</p>
                    </div>
                    <span className="ld-col-count" aria-label={`${c.leads.length} ${c.leads.length === 1 ? 'lead' : 'leads'}`}>
                      {c.leads.length}
                    </span>
                  </header>
                  {c.leads.length ? (
                    c.leads.map((l) => <LeadCard key={l.id} lead={l} ctx={ctx} s={statusOf(l)} unlocking={unlockingId === l.id} />)
                  ) : (
                    <p className="ld-col-empty">No leads right now</p>
                  )}
                </section>
              ))}
            </div>
          ) : (
            <div className="lw-card lw-empty-results">
              <h3>No leads match these filters</h3>
              <p>New requests arrive through the day. Try another trade or remove a filter.</p>
              {activeCount > 0 && (
                <div className="lw-empty-actions">
                  <button type="button" className="lw-btn lw-btn-outline" onClick={reset}>
                    Reset filters
                  </button>
                </div>
              )}
            </div>
          )}

          <section className="ld-prices" id="ld-prices" aria-labelledby="ld-prices-h">
            <div className="ld-prices-head">
              <h2 id="ld-prices-h">Lead prices</h2>
              <p>Priced by the size of the job. Phone numbers are verified on every lead.</p>
            </div>
            <dl className="ld-prices-grid">
              {LEAD_PRICE_BANDS.map(([cap, price, label]) => (
                <div key={cap}>
                  <dt>{label.replace('Small jobs up to', 'Jobs up to')}</dt>
                  <dd>{gbp(price)}</dd>
                </div>
              ))}
              <div className="is-extra">
                <dt>Same day or emergency</dt>
                <dd>+£2 to £3</dd>
              </div>
            </dl>
          </section>
        </main>
      </div>

      <BuyDialog state={buying} wallet={wallet} canTopUp={canTopUp} onClose={() => setBuying(null)} onConfirm={confirmBuy} onTopUp={doTopUp} />
    </PublicInnerLayout>
  );
}
