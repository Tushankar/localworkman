import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import { CheckIcon, ColumnsIcon, GridIcon, ListIcon, LockIcon, SearchIcon, SlidersIcon, XIcon } from '../components/Icons';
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
const SHEET_QUERY = '(max-width: 1024px)';

const LAYOUTS = [
  { value: 'table', label: 'Table', icon: ColumnsIcon },
  { value: 'list', label: 'List', icon: ListIcon },
  { value: 'cards', label: 'Cards', icon: GridIcon },
];
const URGENCY = [
  { value: 'emergency', label: 'Emergency', test: /^emergency/i },
  { value: 'urgent', label: 'Today', test: /^urgent/i },
  { value: 'standard', label: '2 to 3 days', test: /^standard/i },
  { value: 'planned', label: 'Planned', test: /^planned/i },
];
const BUDGETS = [
  { value: 'all', label: 'Any budget' },
  { value: 'small', label: 'Under £750', test: (v) => v < 750 },
  { value: 'mid', label: '£750 to £5,000', test: (v) => v >= 750 && v <= 5000 },
  { value: 'large', label: 'Over £5,000', test: (v) => v > 5000 },
];
const SORTS = [
  { value: 'newest', label: 'Newest first', note: 'Newest requests first' },
  { value: 'value', label: 'Highest job value', note: 'Largest jobs first' },
  { value: 'price', label: 'Lowest lead price', note: 'Cheapest leads first' },
  { value: 'spots', label: 'Most spots left', note: 'Fewest traders so far first' },
];

const urgencyTone = (u = '') => (/^emergency/i.test(u) ? 'is-hot' : /^urgent/i.test(u) ? 'is-warm' : '');
const urgencyLabel = (u = '') => u.replace(/\s*\(.*\)/, '').replace('Urgent Today', 'Today').replace('Standard', '2 to 3 days');
const windowLabel = (w) => (w || 'Flexible').replace(' – ', ' to ');
const maskName = (name = '') =>
  name
    .split(' ')
    .map((w) => `${w[0] || ''}${'•'.repeat(Math.max(3, w.length - 1))}`)
    .join(' ');
const maxOf = (l) => l.maxBuyers || LEAD_MAX_BUYERS;
const spotsLeft = (l) => maxOf(l) - leadBuyersOf(l).length;
const postedLabel = (iso) => {
  const ago = timeAgo(iso);
  return ago === 'Just now' || ago === 'Yesterday' ? ago.toLowerCase() : ago;
};

// ---------- shared pieces ----------

function Spots({ lead, compact = false }) {
  const max = maxOf(lead);
  const taken = leadBuyersOf(lead).length;
  const text = taken >= max ? 'Full' : compact ? `${max - taken} of ${max} left` : `${max - taken} of ${max} spots left`;
  return (
    <span className="ld-spots" title={`${taken} of ${max} traders have bought this lead`}>
      <span className="ld-spots-bar" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={i < taken ? 'is-taken' : ''} style={{ '--i': i }} />
        ))}
      </span>
      <span className="ld-spots-text">{text}</span>
    </span>
  );
}

function StatusTag({ s }) {
  if (s.owned) return <span className="lw-tag is-cert">Bought</span>;
  if (s.isMine) return <span className="lw-tag ld-tag-accent">Your request</span>;
  if (!s.open) return <span className="lw-tag">Full</span>;
  if (s.fresh) return <span className="lw-tag ld-tag-accent">New</span>;
  return null;
}

function CustomerName({ lead, s }) {
  if (s.owned || s.isMine) return <span className="ld-name">{lead.customer}</span>;
  return (
    <span className="ld-name is-locked">
      <LockIcon size={13} />
      <span>
        {maskName(lead.customer)}
        <span className="visually-hidden">, name shown after you buy this lead</span>
      </span>
    </span>
  );
}

/** The one action a lead offers this viewer. */
function LeadAction({ lead, s, ctx, block = false }) {
  const cls = `lw-btn ${block ? 'ld-btn-block' : ''}`;
  if (ctx.role === 'trader' && s.owned) {
    return (
      <Link to={s.jobId ? `/trader/jobs/${s.jobId}` : '/trader/leads'} className={`${cls} ld-btn-owned`}>
        <CheckIcon size={15} /> Open job
      </Link>
    );
  }
  if (!s.open) {
    return (
      <button type="button" className={`${cls} lw-btn-outline`} disabled>
        Full
      </button>
    );
  }
  if (ctx.role === 'trader') {
    return (
      <button type="button" className={`${cls} lw-btn-primary`} onClick={() => ctx.onBuy(lead)} disabled={!ctx.canBuy}>
        Buy for {gbp(s.price)}
      </button>
    );
  }
  if (s.isMine) {
    return (
      <Link to="/customer/jobs" className={`${cls} lw-btn-outline`}>
        View request
      </Link>
    );
  }
  if (ctx.role === 'admin') return null;
  return (
    <Link to={ROUTES.SIGNUP_TRADER} className={`${cls} lw-btn-primary`}>
      Join to buy
    </Link>
  );
}

function TopUps({ onTopUp, busy, inline = false }) {
  return (
    <ul className={`ld-topups ${inline ? 'is-inline' : ''}`}>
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

function PriceRows() {
  return (
    <>
      {LEAD_PRICE_BANDS.map(([cap, price, label]) => (
        <tr key={cap}>
          <th scope="row">{label.replace('Small jobs up to', 'Jobs up to')}</th>
          <td>{gbp(price)}</td>
        </tr>
      ))}
      <tr>
        <th scope="row">Needed today or an emergency</th>
        <td>+£2 to £3</td>
      </tr>
    </>
  );
}

/** Credit, or the join pitch, as one horizontal strip (table and cards layouts). */
function CreditStrip({ ctx }) {
  if (ctx.role === 'trader') {
    return (
      <section className="ld-strip" aria-labelledby="ld-strip-h">
        <div className="ld-strip-balance">
          <h2 id="ld-strip-h">Lead credit</h2>
          <span className="ld-strip-amt">{gbp(ctx.wallet)}</span>
        </div>
        {ctx.canTopUp ? (
          <div className="ld-strip-topup">
            <span className="ld-strip-label">Top up with your card on file</span>
            <TopUps onTopUp={ctx.onTopUp} busy={ctx.topping} inline />
          </div>
        ) : (
          <p className="ld-strip-note">Your account owner or admin tops up lead credit.</p>
        )}
        <a className="ld-strip-link" href="#ld-prices">
          How leads are priced
        </a>
      </section>
    );
  }
  const customer = ctx.role === 'customer';
  return (
    <section className="ld-strip" aria-labelledby="ld-strip-h">
      <div className="ld-strip-balance">
        <h2 id="ld-strip-h">{customer ? 'Have a job?' : 'Are you a tradesperson?'}</h2>
        <p className="ld-strip-note">
          {customer ? `Post it free. Up to ${LEAD_MAX_BUYERS} checked traders can buy it and quote.` : 'Read every job free and pay only for the ones you want. No contract.'}
        </p>
      </div>
      <Link to={customer ? ROUTES.REQUEST_QUOTE : ROUTES.SIGNUP_TRADER} className="lw-btn lw-btn-primary">
        {customer ? 'Post a job' : 'Join as a trader'}
      </Link>
    </section>
  );
}

/** Lead prices as a full-width ruled table under the leads. */
function PriceLedger() {
  return (
    <section className="ld-ledger" id="ld-prices" aria-labelledby="ld-ledger-h">
      <div className="ld-ledger-head">
        <h2 id="ld-ledger-h">How leads are priced</h2>
        <p>By the size of the job, never by how many traders want it. Phone numbers are verified on every lead.</p>
      </div>
      <table className="ld-ledger-table">
        <caption className="visually-hidden">Lead price by estimated job value</caption>
        <tbody>
          <PriceRows />
        </tbody>
      </table>
    </section>
  );
}

// ---------- layout 1: table ----------

function LeadTable({ list, ctx, statusOf }) {
  const [open, setOpen] = useState(null);
  return (
    <table className="ld-table">
      <caption className="visually-hidden">Customer leads</caption>
      <thead>
        <tr>
          <th scope="col">Job</th>
          <th scope="col">Area</th>
          <th scope="col">Budget</th>
          <th scope="col">Needed</th>
          <th scope="col">Posted</th>
          <th scope="col">Traders</th>
          <th scope="col" className="ld-num">
            Price
          </th>
          <th scope="col">
            <span className="visually-hidden">Action</span>
          </th>
        </tr>
      </thead>
      {list.map((l) => {
        const s = statusOf(l);
        const isOpen = open === l.id;
        return (
          <tbody key={l.id} className={`ld-trow ${!s.open && !s.owned ? 'is-full' : ''} ${isOpen ? 'is-open' : ''}`}>
            <tr>
              <td data-label="Job" className="ld-tjob">
                <button type="button" className="ld-tjob-btn" aria-expanded={isOpen} aria-controls={`ld-d-${l.id}`} onClick={() => setOpen(isOpen ? null : l.id)}>
                  <span className="ld-tjob-title">{l.title}</span>
                  <span className="ld-tjob-sub">
                    <span>{l.category}</span>
                    <StatusTag s={s} />
                  </span>
                </button>
              </td>
              <td data-label="Area">
                <span className="ld-tcell">
                  <span>{l.district}</span>
                  <span className="ld-tsub">{l.area}</span>
                </span>
              </td>
              <td data-label="Budget">{budgetBand(l.estValue)}</td>
              <td data-label="Needed">
                <span className={`ld-urg-text ${urgencyTone(l.urgency)}`}>{urgencyLabel(l.urgency)}</span>
              </td>
              <td data-label="Posted" className="ld-muted">
                {postedLabel(l.postedAt)}
              </td>
              <td data-label="Traders">
                <Spots lead={l} compact />
              </td>
              <td data-label="Price" className="ld-num ld-tprice">
                {gbp(s.price)}
              </td>
              <td className="ld-tact">
                <LeadAction lead={l} s={s} ctx={ctx} block />
              </td>
            </tr>
            <tr className="ld-tdetail" id={`ld-d-${l.id}`} hidden={!isOpen}>
              <td colSpan={8}>
                <div className="ld-tdetail-grid">
                  <p>{l.description}</p>
                  <dl className="ld-facts ld-facts-2">
                    <div>
                      <dt>Customer</dt>
                      <dd>
                        <CustomerName lead={l} s={s} />
                      </dd>
                    </div>
                    <div>
                      <dt>Preferred time</dt>
                      <dd>{windowLabel(l.preferredWindow)}</dd>
                    </div>
                    <div>
                      <dt>Photos</dt>
                      <dd>{l.photos || 'None'}</dd>
                    </div>
                    <div>
                      <dt>Phone</dt>
                      <dd>{l.verifiedPhone ? 'Verified' : 'Not verified'}</dd>
                    </div>
                  </dl>
                </div>
              </td>
            </tr>
          </tbody>
        );
      })}
    </table>
  );
}

// ---------- layout 2: list ----------

function LeadListRow({ lead, index, ctx, s }) {
  const [more, setMore] = useState(false);
  const id = `ld-r-${lead.id}`;
  return (
    <article className={`ld-lrow ${!s.open && !s.owned ? 'is-full' : ''}`} aria-labelledby={id}>
      <div className="ld-lrow-price">
        <span className="ld-lrow-num">{index + 1}</span>
        <span className="ld-lrow-amt">{gbp(s.price)}</span>
        <span className="ld-lrow-cap">per lead</span>
      </div>

      <div className="ld-lrow-main">
        <h3 className="ld-lrow-title" id={id}>
          <span>{lead.title}</span>
          <StatusTag s={s} />
        </h3>
        <dl className="ld-facts ld-facts-4">
          <div>
            <dt>Trade</dt>
            <dd>{lead.category}</dd>
          </div>
          <div>
            <dt>Area</dt>
            <dd>
              {lead.district}, {lead.area}
            </dd>
          </div>
          <div>
            <dt>Budget</dt>
            <dd>{budgetBand(lead.estValue)}</dd>
          </div>
          <div>
            <dt>Needed</dt>
            <dd className={`ld-urg-text ${urgencyTone(lead.urgency)}`}>{urgencyLabel(lead.urgency)}</dd>
          </div>
        </dl>
        <p className={`ld-lrow-desc ${more ? 'is-open' : ''}`}>{lead.description}</p>
        <div className="ld-lrow-foot">
          <CustomerName lead={lead} s={s} />
          <span className="ld-muted">{lead.photos ? `${lead.photos} photo${lead.photos === 1 ? '' : 's'}` : 'No photos'}</span>
          <button type="button" className="ld-linkbtn" aria-expanded={more} onClick={() => setMore((v) => !v)}>
            {more ? 'Show less' : 'Read more'}
            <span className="visually-hidden"> about {lead.title}</span>
          </button>
        </div>
      </div>

      <div className="ld-lrow-act">
        <span className="ld-muted">Posted {postedLabel(lead.postedAt)}</span>
        <LeadAction lead={lead} s={s} ctx={ctx} block />
        <Spots lead={lead} />
      </div>
    </article>
  );
}

function ListRail({ ctx }) {
  const customer = ctx.role === 'customer';
  return (
    <div className="ld-rail">
      {ctx.role === 'trader' ? (
        <section className="lw-rail" aria-labelledby="ld-credit-h">
          <div className="lw-rail-head">
            <h2 id="ld-credit-h">Lead credit</h2>
            <Link to="/trader/leads" className="lw-link-btn">
              My CRM
            </Link>
          </div>
          <div className="ld-rail-body">
            <span className="ld-rail-amt">{gbp(ctx.wallet)}</span>
            {ctx.canTopUp ? <TopUps onTopUp={ctx.onTopUp} busy={ctx.topping} /> : <p className="ld-rail-note">Your account owner or admin tops up lead credit.</p>}
          </div>
        </section>
      ) : (
        <section className="lw-rail" aria-labelledby="ld-join-h">
          <div className="lw-rail-head">
            <h2 id="ld-join-h">{customer ? 'Have a job?' : 'For traders'}</h2>
          </div>
          <div className="ld-rail-body">
            <p className="ld-rail-note">
              {customer ? `Post it free. Up to ${LEAD_MAX_BUYERS} checked traders can buy it and quote.` : 'Read every job free and pay only for the ones you want. No contract, and you keep all of the work you win.'}
            </p>
            <Link to={customer ? ROUTES.REQUEST_QUOTE : ROUTES.SIGNUP_TRADER} className="lw-btn lw-btn-primary ld-btn-block">
              {customer ? 'Post a job' : 'Join as a trader'}
            </Link>
          </div>
        </section>
      )}
      <section className="lw-rail" aria-labelledby="ld-price-h" id="ld-prices">
        <div className="lw-rail-head">
          <h2 id="ld-price-h">Lead prices</h2>
        </div>
        <table className="ld-rail-prices">
          <caption className="visually-hidden">Lead price by estimated job value</caption>
          <tbody>
            <PriceRows />
          </tbody>
        </table>
      </section>
    </div>
  );
}

// ---------- layout 3: cards ----------

function LeadCard({ lead, ctx, s }) {
  const id = `ld-c-${lead.id}`;
  return (
    <article className={`ld-card ${!s.open && !s.owned ? 'is-full' : ''}`} aria-labelledby={id}>
      <div className="ld-card-top">
        <span>{lead.category}</span>
        <span className="ld-muted">{postedLabel(lead.postedAt)}</span>
      </div>
      <h3 className="ld-card-title" id={id}>
        {lead.title}
      </h3>
      <p className="ld-card-desc">{lead.description}</p>
      <dl className="ld-facts ld-facts-2">
        <div>
          <dt>Area</dt>
          <dd>
            {lead.district}, {lead.area}
          </dd>
        </div>
        <div>
          <dt>Budget</dt>
          <dd>{budgetBand(lead.estValue)}</dd>
        </div>
        <div>
          <dt>Needed</dt>
          <dd className={`ld-urg-text ${urgencyTone(lead.urgency)}`}>{urgencyLabel(lead.urgency)}</dd>
        </div>
        <div>
          <dt>Customer</dt>
          <dd>
            <CustomerName lead={lead} s={s} />
          </dd>
        </div>
      </dl>
      <div className="ld-card-foot">
        <div className="ld-card-meta">
          <StatusTag s={s} />
          <Spots lead={lead} compact />
        </div>
        <div className="ld-card-buy">
          <span className="ld-card-price">{gbp(s.price)}</span>
          <LeadAction lead={lead} s={s} ctx={ctx} />
        </div>
      </div>
    </article>
  );
}

// ---------- filters ----------

function SearchField({ f, id }) {
  return (
    <div className="lw-input-icon">
      <SearchIcon size={16} />
      <input id={id} type="text" className="lw-input" value={f.q} onChange={(e) => f.setQ(e.target.value)} placeholder="e.g. boiler, NW1" autoComplete="off" />
      {f.q && (
        <button type="button" className="lw-input-clear" aria-label="Clear search" onClick={() => f.setQ('')}>
          <XIcon size={14} />
        </button>
      )}
    </div>
  );
}

/** Filters inline in the header (table and list layouts). */
function FilterBar({ f }) {
  return (
    <div className="ld-filterbar" role="search">
      <label className="visually-hidden" htmlFor="leadSearchBar">
        Job or postcode
      </label>
      <div className="ld-filterbar-search">
        <SearchField f={f} id="leadSearchBar" />
      </div>
      <CustomSelect
        id="leadTrade"
        ariaLabel="Trade"
        value={f.trades.length === 1 ? f.trades[0] : 'all'}
        onChange={(v) => f.setTrades(v === 'all' ? [] : [v])}
        options={[{ value: 'all', label: 'All trades' }, ...f.categories.map((c) => ({ value: c, label: c }))]}
      />
      <CustomSelect id="leadBudget" ariaLabel="Job budget" value={f.budget} onChange={f.setBudget} options={BUDGETS.map(({ value, label }) => ({ value, label }))} />
    </div>
  );
}

function FilterSidebar({ f, open, onClose, count }) {
  return (
    <aside id="leadFilters" className={`filter-card ${open ? 'is-open' : ''}`} aria-label="Lead filters">
      <div className="filter-head">
        <button type="button" className="lw-icon-btn lw-sheet-only" aria-label="Close filters" onClick={onClose}>
          <XIcon size={18} />
        </button>
        <h2 className="filter-head-title">
          <SlidersIcon size={16} />
          <span>Filters</span>
          {f.activeCount > 0 && <span className="lw-filter-count">{f.activeCount}</span>}
        </h2>
        <button type="button" className="filter-reset" onClick={f.reset} disabled={!f.activeCount}>
          Reset all
        </button>
      </div>
      <div className="filter-body">
        <div className="filter-group">
          <label htmlFor="leadSearch" className="filter-title">
            Job or postcode
          </label>
          <SearchField f={f} id="leadSearch" />
        </div>
        <div className="filter-group" role="group" aria-labelledby="leadTradeLabel">
          <span className="filter-title" id="leadTradeLabel">
            Trade
          </span>
          <div className="lw-filter-options">
            {f.categories.map((c) => {
              const n = f.countFor(c);
              return (
                <label key={c} className={`lw-check-filter ${n === 0 ? 'is-empty' : ''}`}>
                  <input type="checkbox" checked={f.trades.includes(c)} onChange={() => f.toggleTrade(c)} />
                  <span className="lw-check-label">{c}</span>
                  <span className="lw-check-count">{n}</span>
                </label>
              );
            })}
          </div>
        </div>
        <div className="filter-group" role="radiogroup" aria-labelledby="leadBudgetLabel">
          <span className="filter-title" id="leadBudgetLabel">
            Job budget
          </span>
          <div className="lw-filter-options">
            {BUDGETS.map((b) => (
              <label key={b.value} className="lw-check-filter">
                <input type="radio" name="leadBudget" checked={f.budget === b.value} onChange={() => f.setBudget(b.value)} />
                <span className="lw-check-label">{b.label}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group" role="group" aria-labelledby="leadAvailLabel">
          <span className="filter-title" id="leadAvailLabel">
            Availability
          </span>
          <div className="lw-filter-options">
            <label className="lw-switch-filter">
              <span className="lw-check-label">
                <span>Show full leads</span>
                <small>{LEAD_MAX_BUYERS} traders already bought them</small>
              </span>
              <input type="checkbox" role="switch" checked={f.showTaken} onChange={(e) => f.setShowTaken(e.target.checked)} />
            </label>
          </div>
        </div>
      </div>
      <div className="filter-cta lw-sheet-only">
        <button type="button" className="lw-btn lw-btn-primary" onClick={onClose}>
          Show {count} {count === 1 ? 'lead' : 'leads'}
        </button>
      </div>
    </aside>
  );
}

// ---------- buy dialog ----------

function BuyDialog({ state, wallet, canTopUp, onClose, onConfirm, onTopUp }) {
  const navigate = useNavigate();
  const lead = state?.lead;
  if (!lead) return <Dialog open={false} onClose={onClose} />;
  const price = leadPriceFor(lead);
  const { phase, job, error, needsTopUp } = state;
  const short = wallet < price;
  const busy = phase === 'buying';

  const footer =
    phase === 'done' ? (
      <>
        <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
          Keep browsing
        </button>
        <button type="button" className="lw-btn lw-btn-primary" onClick={() => navigate(`/trader/jobs/${job.id}`)}>
          Open job room
        </button>
      </>
    ) : (
      <>
        <button type="button" className="lw-btn lw-btn-outline" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="lw-btn lw-btn-primary" onClick={onConfirm} disabled={short || busy} aria-busy={busy || undefined}>
          {busy ? 'Buying…' : `Buy for ${gbp(price)}`}
        </button>
      </>
    );

  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title={phase === 'done' ? 'Lead bought' : 'Buy this lead'}
      description={phase === 'done' ? 'The job is now in your CRM as a new inquiry. Send your quote first.' : lead.title}
      footer={footer}
    >
      <div className={`ld-buy is-${phase}`}>
        <div className="ld-buy-head">
          <span className="ld-lock" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path className="ld-lock-shackle" d="M7 11V7a5 5 0 0 1 10 0v4" />
              <rect x="4" y="11" width="16" height="10" rx="2" />
            </svg>
          </span>
          <div>
            <strong>{lead.category}</strong>
            <span>
              {lead.area ? `${lead.area}, ` : ''}
              {lead.district}. Budget {budgetBand(lead.estValue)}
            </span>
          </div>
        </div>

        {phase !== 'done' ? (
          <>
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
                  <TopUps onTopUp={onTopUp} busy={busy} inline />
                </div>
              ) : (
                <p className="pt-help is-error">Ask your account owner or admin to top up lead credit.</p>
              ))}
          </>
        ) : (
          job && (
            <dl className="ld-summary ld-reveal">
              <dt>Customer</dt>
              <dd style={{ '--n': 0 }}>{job.customer}</dd>
              <dt>Address</dt>
              <dd style={{ '--n': 1 }}>
                {job.address}, {job.postcode}
              </dd>
              <dt>Needed</dt>
              <dd style={{ '--n': 2 }}>{windowLabel(job.preferredWindow)}</dd>
              <dt>Job ref</dt>
              <dd style={{ '--n': 3 }}>{job.id}</dd>
            </dl>
          )
        )}
      </div>
    </Dialog>
  );
}

// ---------- page ----------

export default function LeadsPage() {
  const { rawState, currentUser, myTrader, buyLead, topUpLeads, showToast } = useMarketplace();
  const [params, setParams] = useSearchParams();
  const layout = LAYOUTS.some((l) => l.value === params.get('layout')) ? params.get('layout') : 'table';
  const setLayout = (v) => {
    const next = new URLSearchParams(params);
    next.set('layout', v);
    setParams(next, { replace: true });
  };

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
  const [urgency, setUrgency] = useState([]);
  const [budget, setBudget] = useState('all');
  const [showTaken, setShowTaken] = useState(false);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [buying, setBuying] = useState(null);
  const [topping, setTopping] = useState(false);

  // Small screens: the cards layout's filter column is a sheet; lock scroll and close on Escape
  useEffect(() => {
    if (!filtersOpen || !window.matchMedia(SHEET_QUERY).matches) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setFiltersOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [filtersOpen]);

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
    fresh: Date.now() - new Date(l.postedAt).getTime() < 36e5,
  });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const b = BUDGETS.find((x) => x.value === budget);
    const owned = (l) => isTrader && (!!ownedJob[l.id] || traderOwnsLead(l, myTrader.id));
    let out = board.filter((l) => {
      if (!showTaken && !leadIsOpen(l) && !owned(l)) return false;
      if (trades.length && !trades.includes(l.category)) return false;
      if (urgency.length && !URGENCY.filter((u) => urgency.includes(u.value)).some((u) => u.test.test(l.urgency || ''))) return false;
      if (b?.test && !b.test(l.estValue)) return false;
      if (photosOnly && !l.photos) return false;
      if (s && ![l.title, l.description, l.category, l.district, l.area].some((x) => String(x || '').toLowerCase().includes(s))) return false;
      return true;
    });
    if (sort === 'value') out = [...out].sort((a, c) => c.estValue - a.estValue);
    if (sort === 'price') out = [...out].sort((a, c) => leadPriceFor(a) - leadPriceFor(c));
    if (sort === 'spots') out = [...out].sort((a, c) => spotsLeft(c) - spotsLeft(a));
    return out;
  }, [board, q, trades, urgency, budget, showTaken, photosOnly, sort, ownedJob, isTrader, myTrader]);

  const toggleIn = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const activeCount = (q ? 1 : 0) + trades.length + urgency.length + (budget !== 'all' ? 1 : 0) + (showTaken ? 1 : 0) + (photosOnly ? 1 : 0);
  const reset = () => {
    setQ('');
    setTrades([]);
    setUrgency([]);
    setBudget('all');
    setShowTaken(false);
    setPhotosOnly(false);
  };
  const f = {
    q,
    setQ,
    trades,
    setTrades,
    toggleTrade: (c) => toggleIn(trades, setTrades, c),
    budget,
    setBudget,
    showTaken,
    setShowTaken,
    categories,
    countFor: (cat) => board.filter((l) => l.category === cat && (showTaken || leadIsOpen(l))).length,
    activeCount,
    reset,
  };

  const confirmBuy = () => {
    if (!buying) return;
    const leadId = buying.lead.id;
    setBuying((u) => ({ ...u, phase: 'buying', error: null }));
    setTimeout(
      () => {
        const res = buyLead.silent(leadId);
        if (res.ok) setBuying((u) => ({ ...u, phase: 'done', job: res.result.job }));
        else setBuying((u) => ({ ...u, phase: 'confirm', error: res.error, needsTopUp: !!res.needsTopUp }));
      },
      reducedMotion() ? 0 : 600
    );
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

  const ctx = {
    role: currentUser?.role || 'guest',
    canBuy,
    canTopUp,
    wallet,
    topping,
    onTopUp: doTopUp,
    onBuy: (lead) => setBuying({ lead, phase: 'confirm' }),
  };
  const openCount = board.filter(leadIsOpen).length;
  const tradeLabel = trades.length === 1 ? trades[0] : trades.length > 1 ? `${trades.length} trades` : 'All trades';
  const myTradeOn = isTrader && trades.length === 1 && trades[0] === myTrader.category;

  const empty = (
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
  );
  const resultsBar = (
    <div className="lw-results-bar">
      <span>
        Showing <strong>{list.length}</strong> of {board.length} leads
      </span>
      <span>{SORTS.find((s) => s.value === sort)?.note}</span>
    </div>
  );

  return (
    <PublicInnerLayout
      showStrip
      stripText="Homeowners post jobs free. Traders pay only for the leads they buy, from £4."
      stripLinkText="See Trade Pro pricing"
      stripLinkTo={ROUTES.PRICING}
    >
      <div className={`lw-search-page ld-page is-${layout}`}>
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
                  {openCount} open {openCount === 1 ? 'lead' : 'leads'} from homeowners. Read every job free and pay only for the ones you buy.
                </p>
              </div>
              <div className="lw-search-controls">
                {layout === 'cards' && (
                  <button type="button" className="lw-filter-toggle" aria-expanded={filtersOpen} aria-controls="leadFilters" onClick={() => setFiltersOpen(true)}>
                    <SlidersIcon size={16} />
                    <span>Filters</span>
                    {activeCount > 0 && <span className="lw-filter-count">{activeCount}</span>}
                  </button>
                )}
                <div className="lw-segmented" role="group" aria-label="Layout">
                  {LAYOUTS.map(({ value, label, icon: Icon }) => (
                    <button key={value} type="button" className={`lw-seg-btn ${layout === value ? 'is-active' : ''}`} aria-pressed={layout === value} onClick={() => setLayout(value)}>
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
                <div className="lw-sort">
                  <span className="lw-sort-label" aria-hidden="true">
                    Sort
                  </span>
                  <CustomSelect id="leadSort" ariaLabel="Sort leads" alignRight value={sort} onChange={setSort} options={SORTS.map(({ value, label }) => ({ value, label }))} />
                </div>
              </div>
            </div>

            {layout !== 'cards' && <FilterBar f={f} />}

            <div className="lw-quick-filters" role="group" aria-label="Quick filters">
              {isTrader && myTrader.category && (
                <button type="button" className={`lw-chip ${myTradeOn ? 'is-on' : ''}`} aria-pressed={myTradeOn} onClick={() => setTrades(myTradeOn ? [] : [myTrader.category])}>
                  My trade
                </button>
              )}
              {URGENCY.map((u) => (
                <button key={u.value} type="button" className={`lw-chip ${urgency.includes(u.value) ? 'is-on' : ''}`} aria-pressed={urgency.includes(u.value)} onClick={() => toggleIn(urgency, setUrgency, u.value)}>
                  {u.label}
                </button>
              ))}
              <button type="button" className={`lw-chip ${photosOnly ? 'is-on' : ''}`} aria-pressed={photosOnly} onClick={() => setPhotosOnly((v) => !v)}>
                With photos
              </button>
              {layout !== 'cards' && (
                <button type="button" className={`lw-chip ${showTaken ? 'is-on' : ''}`} aria-pressed={showTaken} onClick={() => setShowTaken((v) => !v)}>
                  Show full leads
                </button>
              )}
              {activeCount > 0 && (
                <button type="button" className="lw-active-clear" onClick={reset}>
                  Clear all
                </button>
              )}
            </div>
          </div>
        </section>

        <main className="lw-container ld-main">
          {layout === 'table' && (
            <div className="ld-stack">
              <CreditStrip ctx={ctx} />
              {list.length ? (
                <div className="lw-results ld-table-box">
                  {resultsBar}
                  <LeadTable list={list} ctx={ctx} statusOf={statusOf} />
                </div>
              ) : (
                empty
              )}
              <PriceLedger />
            </div>
          )}

          {layout === 'list' && (
            <div className="ld-list-layout">
              <section className="lw-results-col" aria-label="Leads">
                {list.length ? (
                  <div className="lw-results">
                    {resultsBar}
                    {list.map((l, i) => (
                      <LeadListRow key={l.id} lead={l} index={i} ctx={ctx} s={statusOf(l)} />
                    ))}
                  </div>
                ) : (
                  empty
                )}
              </section>
              <ListRail ctx={ctx} />
            </div>
          )}

          {layout === 'cards' && (
            <div className="search-layout ld-cards-layout">
              {filtersOpen && <button type="button" className="lw-sheet-backdrop" aria-label="Close filters" tabIndex={-1} onClick={() => setFiltersOpen(false)} />}
              <FilterSidebar f={f} open={filtersOpen} onClose={() => setFiltersOpen(false)} count={list.length} />
              <section className="lw-results-col ld-stack" aria-label="Leads">
                <CreditStrip ctx={ctx} />
                {list.length ? (
                  <div className="ld-card-grid">
                    {list.map((l) => (
                      <LeadCard key={l.id} lead={l} ctx={ctx} s={statusOf(l)} />
                    ))}
                  </div>
                ) : (
                  empty
                )}
                <PriceLedger />
              </section>
            </div>
          )}
        </main>
      </div>

      <BuyDialog state={buying} wallet={wallet} canTopUp={canTopUp} onClose={() => setBuying(null)} onConfirm={confirmBuy} onTopUp={doTopUp} />
    </PublicInnerLayout>
  );
}
