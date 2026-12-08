import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckIcon, ClockIcon, ImageIcon, LockIcon, PinIcon, SearchIcon, ShieldIcon } from '../components/Icons';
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

const URGENCY_FILTERS = [
  { value: 'all', label: 'Any urgency' },
  { value: 'emergency', label: 'Emergency', test: /^emergency/i },
  { value: 'urgent', label: 'Today', test: /^urgent/i },
  { value: 'standard', label: '2 to 3 days', test: /^standard/i },
  { value: 'planned', label: 'Planned', test: /^planned/i },
];

const urgencyTone = (u = '') => (/^emergency/i.test(u) ? 'hot' : /^urgent/i.test(u) ? 'warm' : /^planned/i.test(u) ? 'calm' : 'std');
const urgencyLabel = (u = '') => u.replace(/\s*\(.*\)/, '').replace('Urgent Today', 'Today').replace('Standard', '2 to 3 days');
const maskName = (name = '') =>
  name
    .split(' ')
    .map((w) => `${w[0] || ''}${'•'.repeat(Math.max(3, w.length - 1))}`)
    .join(' ');
// One stable hue per trade so the board scans by colour
const hueOf = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

/** Counts from 0 to `value` once the element is on screen. */
function useCountUp(value, ms = 1100) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (reducedMotion()) {
      setShown(value);
      return undefined;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

function CountUp({ value, money = false }) {
  const n = useCountUp(value);
  return <>{money ? gbp(Math.round(n)) : Math.round(n).toLocaleString('en-GB')}</>;
}

export function LeadsIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 4v7a6 6 0 0 0 12 0V4h-4v7a2 2 0 0 1-4 0V4z" />
      <path d="M6 8h4M14 8h4" />
    </svg>
  );
}

/** The hero's right column: the newest leads arriving one after another. */
function LiveFeed({ leads }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (leads.length < 2 || reducedMotion()) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), 3200);
    return () => clearInterval(id);
  }, [leads.length]);
  if (!leads.length) return null;
  const visible = [0, 1, 2].map((i) => leads[(tick + i) % leads.length]).filter(Boolean);
  return (
    <div className="ld-feed" data-no-reveal aria-hidden="true">
      <div className="ld-feed-head">
        <span className="ld-live-dot" /> Live requests
        <span className="ld-feed-sub">near you</span>
      </div>
      <div className="ld-feed-stack">
        {visible.map((l, i) => (
          <div key={`${l.id}-${tick + i}`} className={`ld-feed-card is-${i}`} style={{ '--hue': hueOf(l.category) }}>
            <div className="ld-feed-top">
              <span className="ld-cat-dot" />
              <span className="ld-feed-cat">{l.category}</span>
              <span className="ld-feed-price">{gbp(leadPriceFor(l))}</span>
            </div>
            <div className="ld-feed-title">{l.title}</div>
            <div className="ld-feed-meta">
              <span>{l.district}</span>
              <span>·</span>
              <span>{budgetBand(l.estValue)}</span>
              <span className={`ld-urg is-${urgencyTone(l.urgency)}`}>{urgencyLabel(l.urgency)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SlotsMeter({ lead }) {
  const max = lead.maxBuyers || LEAD_MAX_BUYERS;
  const taken = leadBuyersOf(lead).length;
  return (
    <div className="ld-slots" title={`${taken} of ${max} traders have unlocked this lead`}>
      <div className="ld-slots-pips">
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={i < taken ? 'is-taken' : ''} style={{ '--i': i }} />
        ))}
      </div>
      <span className="ld-slots-text">
        {taken >= max ? 'Fully taken' : taken === 0 ? 'Be the first trader' : `${max - taken} of ${max} spots left`}
      </span>
    </div>
  );
}

function LeadCard({ lead, viewer, owned, ownedJobId, onUnlock }) {
  const price = leadPriceFor(lead);
  const open = leadIsOpen(lead);
  const fresh = Date.now() - new Date(lead.postedAt).getTime() < 1000 * 60 * 60;
  const isMine = viewer.role === 'customer' && viewer.id === lead.customerId;

  let action;
  if (viewer.role === 'trader' && owned) {
    action = (
      <Link to={ownedJobId ? `/trader/jobs/${ownedJobId}` : '/trader/leads'} className="ld-btn ld-btn-owned">
        <CheckIcon size={15} /> Unlocked, open job
      </Link>
    );
  } else if (!open) {
    action = (
      <button type="button" className="ld-btn ld-btn-muted" disabled>
        Fully taken
      </button>
    );
  } else if (viewer.role === 'trader') {
    action = (
      <button type="button" className="ld-btn ld-btn-unlock" onClick={() => onUnlock(lead)} disabled={!viewer.canBuy}>
        <LockIcon size={15} /> <span>Unlock</span>
        <span className="ld-btn-price">{gbp(price)}</span>
      </button>
    );
  } else if (isMine) {
    action = (
      <Link to="/customer/jobs" className="ld-btn ld-btn-owned">
        Your request
      </Link>
    );
  } else if (viewer.role === 'admin') {
    action = <span className="ld-btn ld-btn-muted">{gbp(price)} per unlock</span>;
  } else {
    action = (
      <Link to={ROUTES.SIGNUP_TRADER} className="ld-btn ld-btn-unlock">
        <LockIcon size={15} /> <span>Join to unlock</span>
        <span className="ld-btn-price">{gbp(price)}</span>
      </Link>
    );
  }

  return (
    <article
      className={`ld-card ${owned ? 'is-owned' : ''} ${!open && !owned ? 'is-filled' : ''} ${viewer.matchCategory && viewer.matchCategory === lead.category ? 'is-match' : ''}`}
      style={{ '--hue': hueOf(lead.category) }}
      data-reveal
    >
      <div className="ld-card-glow" aria-hidden="true" />
      <header className="ld-card-head">
        <span className="ld-cat">
          <span className="ld-cat-dot" />
          {lead.category}
        </span>
        {fresh && open && <span className="ld-new">New</span>}
        <time className="ld-time" dateTime={lead.postedAt}>
          {timeAgo(lead.postedAt)}
        </time>
      </header>

      <h3 className="ld-card-title">{lead.title}</h3>
      <p className="ld-card-desc">{lead.description}</p>

      <ul className="ld-facts">
        <li>
          <PinIcon size={14} /> {lead.area ? `${lead.area}, ` : ''}
          {lead.district}
        </li>
        <li className={`ld-urg is-${urgencyTone(lead.urgency)}`}>
          <ClockIcon size={14} /> {urgencyLabel(lead.urgency)}
        </li>
        <li className="ld-budget">
          Budget <strong>{budgetBand(lead.estValue)}</strong>
        </li>
        {lead.photos > 0 && (
          <li>
            <ImageIcon size={14} /> {lead.photos} photo{lead.photos === 1 ? '' : 's'}
          </li>
        )}
      </ul>

      <div className="ld-locked">
        <span className={`ld-locked-name ${owned || isMine ? 'is-clear' : ''}`}>{owned || isMine ? lead.customer : maskName(lead.customer)}</span>
        {lead.verifiedPhone && (
          <span className="ld-verified">
            <ShieldIcon size={13} /> Phone verified
          </span>
        )}
      </div>

      <footer className="ld-card-foot">
        <SlotsMeter lead={lead} />
        {action}
      </footer>
    </article>
  );
}

function TopUpPacks({ onTopUp, busy }) {
  return (
    <div className="ld-packs">
      {LEAD_TOPUPS.map((p) => (
        <button key={p.amount} type="button" className={`ld-pack ${p.popular ? 'is-popular' : ''}`} onClick={() => onTopUp(p.amount)} disabled={busy}>
          {p.popular && <span className="ld-pack-flag">Best value</span>}
          <span className="ld-pack-amt">{gbp(p.amount)}</span>
          <span className="ld-pack-bonus">{p.bonus ? `+${gbp(p.bonus)} free` : 'No bonus'}</span>
        </button>
      ))}
    </div>
  );
}

/** Confirm, unlock animation, then the revealed customer details. */
function UnlockDialog({ state, wallet, onClose, onConfirm, onTopUp, canTopUp }) {
  const navigate = useNavigate();
  const lead = state?.lead;
  if (!lead) return <Dialog open={false} onClose={onClose} />;
  const price = leadPriceFor(lead);
  const { phase, job, error, needsTopUp } = state;
  const short = wallet < price;

  return (
    <Dialog
      open
      onClose={phase === 'unlocking' ? () => {} : onClose}
      title={phase === 'done' ? 'Lead unlocked' : `Unlock this lead for ${gbp(price)}`}
      description={phase === 'done' ? 'Say hello in the job room and send your quote first.' : lead.title}
    >
      <div className={`ld-unlock is-${phase}`}>
        <div className="ld-lock-stage" aria-hidden="true">
          <svg className="ld-lock-svg" viewBox="0 0 64 64" width="72" height="72">
            <path className="ld-lock-shackle" d="M20 28v-8a12 12 0 0 1 24 0v8" fill="none" strokeWidth="5" strokeLinecap="round" />
            <rect className="ld-lock-body" x="12" y="28" width="40" height="28" rx="7" />
            <circle className="ld-lock-hole" cx="32" cy="41" r="4" />
          </svg>
          <span className="ld-lock-ring" />
          {phase === 'done' && (
            <span className="ld-burst">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ '--a': `${(360 / 14) * i}deg`, '--d': `${40 + (i % 3) * 16}px` }} />
              ))}
            </span>
          )}
        </div>

        {phase !== 'done' && (
          <>
            <dl className="ld-receipt">
              <dt>Lead price</dt>
              <dd>{gbp(price)}</dd>
              <dt>Your lead credit</dt>
              <dd>{gbp(wallet)}</dd>
              <dt>After unlocking</dt>
              <dd className={short ? 'is-short' : ''}>{short ? 'Not enough credit' : gbp(wallet - price)}</dd>
            </dl>
            <ul className="ld-gets">
              <li><CheckIcon size={14} /> Customer name and full address</li>
              <li><CheckIcon size={14} /> A private job room to chat and send your quote</li>
              <li><CheckIcon size={14} /> At most {LEAD_MAX_BUYERS} traders ever get this lead</li>
            </ul>
            {error && (
              <p className="ld-error" role="alert">
                {error}
              </p>
            )}
            {(short || needsTopUp) &&
              (canTopUp ? (
                <div className="ld-topup-inline">
                  <p className="ld-topup-title">Top up to unlock</p>
                  <TopUpPacks onTopUp={onTopUp} busy={phase === 'unlocking'} />
                </div>
              ) : (
                <p className="ld-error">Ask your account owner or admin to top up lead credit.</p>
              ))}
            <div className="ld-dialog-actions">
              <button type="button" className="lw-btn lw-btn-outline" onClick={onClose} disabled={phase === 'unlocking'}>
                Not now
              </button>
              <button type="button" className="ld-btn ld-btn-unlock ld-btn-lg" onClick={onConfirm} disabled={short || phase === 'unlocking'} aria-busy={phase === 'unlocking' || undefined}>
                {phase === 'unlocking' ? 'Unlocking…' : `Unlock for ${gbp(price)}`}
              </button>
            </div>
          </>
        )}

        {phase === 'done' && job && (
          <>
            <dl className="ld-reveal">
              <dt>Customer</dt>
              <dd style={{ '--n': 0 }}>{job.customer}</dd>
              <dt>Address</dt>
              <dd style={{ '--n': 1 }}>
                {job.address}, {job.postcode}
              </dd>
              <dt>When</dt>
              <dd style={{ '--n': 2 }}>
                {urgencyLabel(job.urgency)}, {job.preferredWindow}
              </dd>
              <dt>Job ref</dt>
              <dd style={{ '--n': 3 }}>{job.id}, now in your CRM as a new inquiry</dd>
            </dl>
            <div className="ld-dialog-actions">
              <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
                Keep browsing
              </button>
              <button type="button" className="ld-btn ld-btn-unlock ld-btn-lg" onClick={() => navigate(`/trader/jobs/${job.id}`)}>
                Open job room
              </button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

export default function LeadsPage() {
  const { rawState, currentUser, myTrader, buyLead, topUpLeads, showToast } = useMarketplace();
  const allLeads = useMemo(
    () => [...(rawState.leads || [])].sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt)),
    [rawState.leads]
  );
  const isTrader = currentUser?.role === 'trader' && !!myTrader;
  const canBuy = isTrader && hasTraderPermission(currentUser, 'leads');
  const canTopUp = isTrader && canManageBusiness(currentUser);
  const wallet = isTrader ? leadWalletOf(myTrader) : 0;

  const [q, setQ] = useState('');
  const [trade, setTrade] = useState(isTrader ? 'mine' : 'all');
  const [urgency, setUrgency] = useState('all');
  const [sort, setSort] = useState('newest');
  const [showTaken, setShowTaken] = useState(false);
  const [unlock, setUnlock] = useState(null);
  const [topping, setTopping] = useState(false);

  const categories = useMemo(() => [...new Set(allLeads.map((l) => l.category))].sort(), [allLeads]);

  // Which job a trader got from each lead they own (bought or sent to them directly)
  const ownedJob = useMemo(() => {
    const map = {};
    if (!isTrader) return map;
    rawState.jobs.forEach((j) => {
      if (j.traderId === myTrader.id && j.leadId) map[j.leadId] = j.id;
    });
    allLeads.forEach((l) => {
      if (l.directTraderId === myTrader.id && l.jobId) map[l.id] = l.jobId;
    });
    return map;
  }, [isTrader, rawState.jobs, allLeads, myTrader]);

  const leads = useMemo(() => {
    const s = q.trim().toLowerCase();
    const u = URGENCY_FILTERS.find((f) => f.value === urgency);
    let list = allLeads.filter((l) => {
      if (isTrader && l.directTraderId === myTrader.id) return false;
      if (!showTaken && !leadIsOpen(l) && !ownedJob[l.id]) return false;
      if (trade === 'mine' && isTrader && l.category !== myTrader.category) return false;
      if (trade !== 'all' && trade !== 'mine' && l.category !== trade) return false;
      if (u?.test && !u.test.test(l.urgency || '')) return false;
      if (s && ![l.title, l.description, l.category, l.district, l.area].some((x) => String(x || '').toLowerCase().includes(s))) return false;
      return true;
    });
    if (sort === 'value') list = [...list].sort((a, b) => b.estValue - a.estValue);
    if (sort === 'price') list = [...list].sort((a, b) => leadPriceFor(a) - leadPriceFor(b));
    return list;
  }, [allLeads, q, trade, urgency, sort, showTaken, isTrader, myTrader, ownedJob]);

  const open = allLeads.filter(leadIsOpen);
  const avgValue = open.length ? open.reduce((n, l) => n + l.estValue, 0) / open.length : 0;
  const avgPrice = open.length ? open.reduce((n, l) => n + leadPriceFor(l), 0) / open.length : 0;
  const weekAgo = Date.now() - 7 * 864e5;
  const unlocksThisWeek = allLeads.reduce((n, l) => n + leadBuyersOf(l).filter((b) => new Date(b.at).getTime() > weekAgo).length, 0);

  const viewer = {
    id: currentUser?.id,
    role: currentUser?.role || 'guest',
    canBuy,
    matchCategory: isTrader ? myTrader.category : null,
  };

  const confirmUnlock = () => {
    if (!unlock) return;
    setUnlock((u) => ({ ...u, phase: 'unlocking', error: null }));
    // Let the lock animation play before the reveal
    setTimeout(
      () => {
        const res = buyLead.silent(unlock.lead.id);
        if (res.ok) setUnlock((u) => ({ ...u, phase: 'done', job: res.result.job }));
        else setUnlock((u) => ({ ...u, phase: 'confirm', error: res.error, needsTopUp: !!res.needsTopUp }));
      },
      reducedMotion() ? 0 : 850
    );
  };

  const doTopUp = (amount) => {
    setTopping(true);
    const res = topUpLeads(amount);
    setTopping(false);
    if (res.ok) {
      showToast(`Added ${gbp(res.result.credit)} lead credit`);
      setUnlock((u) => (u ? { ...u, error: null, needsTopUp: false } : u));
    }
  };

  const filtersActive = q || trade !== (isTrader ? 'mine' : 'all') || urgency !== 'all' || showTaken;

  return (
    <PublicInnerLayout
      showStrip
      stripText="Homeowners post jobs free. Traders pay only for the leads they choose, from £4."
      stripLinkText="See Trade Pro pricing"
      stripLinkTo={ROUTES.PRICING}
    >
      <section className="ld-hero">
        <div className="ld-aurora" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="ld-grid-lines" aria-hidden="true" />
        <div className="lw-container ld-hero-inner">
          <div className="ld-hero-copy">
            <span className="ld-eyebrow">
              <span className="ld-live-dot" /> {open.length} live leads right now
            </span>
            <h1 className="ld-h1">
              Real jobs from real homeowners. <span className="ld-h1-accent">Pay only for the ones you want.</span>
            </h1>
            <p className="ld-lead">
              Every request posted on Local Workman lands here. See the job, the area and the budget for free, then unlock the customer for a one-off price. No contract, no
              commission, and never more than {LEAD_MAX_BUYERS} traders per lead.
            </p>
            <div className="ld-hero-ctas">
              {isTrader ? (
                <a href="#ld-board" className="ld-btn ld-btn-unlock ld-btn-lg">
                  <LeadsIcon size={17} /> Browse leads
                </a>
              ) : currentUser?.role === 'customer' ? (
                <Link to={ROUTES.REQUEST_QUOTE} className="ld-btn ld-btn-unlock ld-btn-lg">
                  Post a job for free
                </Link>
              ) : (
                <Link to={ROUTES.SIGNUP_TRADER} className="ld-btn ld-btn-unlock ld-btn-lg">
                  <LeadsIcon size={17} /> Start getting leads
                </Link>
              )}
              <a href="#ld-pricing" className="ld-btn ld-btn-glass ld-btn-lg">
                How lead pricing works
              </a>
            </div>
            <dl className="ld-stats">
              <div>
                <dt>Open leads</dt>
                <dd>
                  <CountUp value={open.length} />
                </dd>
              </div>
              <div>
                <dt>Average job value</dt>
                <dd>
                  <CountUp value={avgValue} money />
                </dd>
              </div>
              <div>
                <dt>Average lead price</dt>
                <dd>
                  <CountUp value={avgPrice} money />
                </dd>
              </div>
              <div>
                <dt>Unlocked this week</dt>
                <dd>
                  <CountUp value={unlocksThisWeek} />
                </dd>
              </div>
            </dl>
          </div>
          <LiveFeed leads={open.length ? open : allLeads} />
        </div>
      </section>

      <main className="ld-main" id="ld-board">
        <div className="lw-container">
          {isTrader && (
            <section className="ld-wallet" data-reveal aria-label="Lead credit">
              <div className="ld-wallet-balance">
                <span className="ld-wallet-label">Lead credit</span>
                <span className="ld-wallet-amt">
                  <CountUp value={wallet} money />
                </span>
                <span className="ld-wallet-sub">
                  {myTrader.name} · {myTrader.category}
                </span>
              </div>
              {canTopUp ? (
                <div className="ld-wallet-topup">
                  <span className="ld-wallet-label">Top up with your card on file</span>
                  <TopUpPacks onTopUp={doTopUp} busy={topping} />
                </div>
              ) : (
                <p className="ld-wallet-note">Your account owner or admin tops up lead credit. You can unlock leads while there is credit.</p>
              )}
              {!canBuy && <p className="ld-wallet-note">Your role cannot unlock leads. Ask your account owner for lead access.</p>}
            </section>
          )}

          {currentUser?.role === 'customer' && (
            <section className="ld-customer-note" data-reveal>
              <div>
                <strong>Have a job that needs doing?</strong>
                <p>Post it free and choose to share it here. Up to {LEAD_MAX_BUYERS} verified traders can unlock it and quote. Your name and address stay hidden until they do.</p>
              </div>
              <Link to={ROUTES.REQUEST_QUOTE} className="ld-btn ld-btn-unlock">
                Post a job
              </Link>
            </section>
          )}

          <div className="ld-toolbar" role="search">
            <label className="ld-search">
              <SearchIcon size={16} />
              <input type="search" placeholder="Search jobs, trades or postcodes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" />
            </label>
            <select className="ld-select" value={trade} onChange={(e) => setTrade(e.target.value)} aria-label="Trade">
              {isTrader && <option value="mine">My trade ({myTrader.category})</option>}
              <option value="all">All trades</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="ld-chips" role="group" aria-label="Urgency">
              {URGENCY_FILTERS.map((f) => (
                <button key={f.value} type="button" className={`ld-chip ${urgency === f.value ? 'is-active' : ''}`} aria-pressed={urgency === f.value} onClick={() => setUrgency(f.value)}>
                  {f.label}
                </button>
              ))}
            </div>
            <select className="ld-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="newest">Newest first</option>
              <option value="value">Highest job value</option>
              <option value="price">Cheapest lead</option>
            </select>
            <label className="ld-toggle">
              <input type="checkbox" checked={showTaken} onChange={(e) => setShowTaken(e.target.checked)} />
              <span>Show fully taken</span>
            </label>
          </div>

          <p className="ld-count" aria-live="polite">
            {leads.length} lead{leads.length === 1 ? '' : 's'}
            {filtersActive && (
              <button
                type="button"
                className="ld-clear"
                onClick={() => {
                  setQ('');
                  setTrade(isTrader ? 'mine' : 'all');
                  setUrgency('all');
                  setShowTaken(false);
                }}
              >
                Clear filters
              </button>
            )}
          </p>

          {leads.length ? (
            <div className="ld-grid">
              {leads.map((l) => (
                <LeadCard
                  key={l.id}
                  lead={l}
                  viewer={viewer}
                  owned={isTrader && (!!ownedJob[l.id] || traderOwnsLead(l, myTrader.id))}
                  ownedJobId={ownedJob[l.id]}
                  onUnlock={(lead) => setUnlock({ lead, phase: 'confirm' })}
                />
              ))}
            </div>
          ) : (
            <div className="ld-empty" data-reveal>
              <LeadsIcon size={28} />
              <strong>No leads match these filters</strong>
              <p>{trade === 'mine' ? 'Nothing new in your trade right now. Try all trades, or check back soon.' : 'Try a wider search.'}</p>
            </div>
          )}

          <section className="ld-how" id="ld-pricing" data-reveal>
            <div className="ld-how-head">
              <h2>Simple, fair lead pricing</h2>
              <p>The price depends on the size of the job, not on how many traders want it. Emergency and same-day jobs cost a little more because they convert fastest.</p>
            </div>
            <div className="ld-how-grid">
              <ol className="ld-steps">
                <li>
                  <span className="ld-step-n">1</span>
                  <div>
                    <strong>A homeowner posts a job</strong>
                    <p>Trade, description, area, urgency and photos. Phone numbers are verified.</p>
                  </div>
                </li>
                <li>
                  <span className="ld-step-n">2</span>
                  <div>
                    <strong>You read it for free</strong>
                    <p>Decide if it suits your trade, your diary and your travel area before you pay a penny.</p>
                  </div>
                </li>
                <li>
                  <span className="ld-step-n">3</span>
                  <div>
                    <strong>Unlock and quote</strong>
                    <p>Get the customer’s name, address and a private job room. Win the work, keep 100% of it.</p>
                  </div>
                </li>
              </ol>
              <table className="ld-bands">
                <caption className="visually-hidden">Lead price by estimated job value</caption>
                <thead>
                  <tr>
                    <th scope="col">Estimated job value</th>
                    <th scope="col">Lead price</th>
                  </tr>
                </thead>
                <tbody>
                  {LEAD_PRICE_BANDS.map(([cap, price, label]) => (
                    <tr key={cap}>
                      <td>{label}</td>
                      <td>{gbp(price)}</td>
                    </tr>
                  ))}
                  <tr className="ld-bands-extra">
                    <td>Same day or emergency</td>
                    <td>+£2 to £3</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <UnlockDialog state={unlock} wallet={wallet} canTopUp={canTopUp} onClose={() => setUnlock(null)} onConfirm={confirmUnlock} onTopUp={doTopUp} />
    </PublicInnerLayout>
  );
}
