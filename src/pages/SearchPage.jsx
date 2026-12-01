import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import bannerCctv from '../assets/uk_banner_cctv.jpg';
import bannerInteriors from '../assets/uk_banner_interiors.jpg';
import bannerRemovals from '../assets/uk_banner_removals.jpg';
import tileRepairs from '../assets/uk_tile_repairs.jpg';
import {
  BriefcaseIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  ListIcon,
  PinIcon,
  SearchIcon,
  ShieldIcon,
  SlidersIcon,
  StarFilledIcon,
  VerifiedSealIcon,
  XIcon,
} from '../components/Icons';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import OpenStreetMapView from '../components/OpenStreetMapView';
import CustomSelect from '../components/CustomSelect';
import { computeAIScore } from '../services/aiMatchService';
import { detectNearestUKHub } from '../utils/geolocation';
import AccountTypeBadge from '../portals/customer/AccountTypeBadge';

const ACCOUNT_TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'sole_trader', label: 'Sole traders' },
  { value: 'company', label: 'Limited companies' },
];

const RADIUS_PRESETS = [1, 3, 5, 10, 25, 50];
const RADIUS_MIN = 1;
const RADIUS_MAX = 50;
const DEFAULT_RADIUS = 10;
const FAST_REPLY_MINS = 15;

const QUICK_TRADES = ['Plumber', 'Electrician', 'Boiler', 'Locksmith', 'Builder'];

const RATING_OPTIONS = [
  { value: 0, label: 'Any' },
  { value: 4.5, label: '4.5+' },
  { value: 4.8, label: '4.8+' },
];

const ACCREDITATIONS = [
  { id: 'gas-safe', label: 'Gas Safe Register', match: /gas\s*safe/i },
  { id: 'niceic', label: 'NICEIC', match: /niceic/i },
  { id: 'fmb', label: 'Federation of Master Builders', match: /\bfmb\b/i },
  { id: 'mla', label: 'Master Locksmiths (MLA)', match: /\bmla\b/i },
  { id: 'safecontractor', label: 'SafeContractor', match: /safecontractor/i },
];

function matchesAccreditation(trader, ids) {
  if (!ids.length) return true;
  return ACCREDITATIONS.some((a) => ids.includes(a.id) && a.match.test(trader.cert || ''));
}

function getTraderThumb(trader) {
  const cat = (trader?.category || '').toLowerCase();
  if (cat.includes('plumb') || cat.includes('gas') || cat.includes('boiler') || cat.includes('heat')) {
    return 'https://images.unsplash.com/photo-1676210134188-4c05dd172f89?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('electr') || cat.includes('ev')) {
    return 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('lock') || cat.includes('secur')) {
    return bannerCctv;
  }
  if (cat.includes('build') || cat.includes('paint') || cat.includes('carp') || cat.includes('loft')) {
    return 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('remov') || cat.includes('clean')) {
    return bannerRemovals;
  }
  return bannerInteriors;
}

function parseCalloutNumber(callout = '') {
  const num = Number(String(callout).replace(/[^\d.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 999;
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, setCity, setRadius, showToast, t } = useMarketplace();
  const typeParam = searchParams.get('type');
  const accountType = typeParam === 'sole_trader' || typeParam === 'company' ? typeParam : 'all';
  const setAccountType = (value) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === 'all') next.delete('type');
        else next.set('type', value);
        return next;
      },
      { replace: true }
    );

  const [queryTerm, setQueryTerm] = useState(searchParams.get('q') || '');
  const [viewMode, setViewMode] = useState(searchParams.get('view') === 'map' ? 'map' : 'list');
  const [sortMode, setSortMode] = useState('recommended');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [accreditations, setAccreditations] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [fastReply, setFastReply] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedPin, setSelectedPin] = useState('t1');

  useEffect(() => {
    const paramCity = searchParams.get('city');
    const paramRad = searchParams.get('radius');
    const paramQ = searchParams.get('q');
    if (paramCity) setCity(paramCity);
    if (paramRad) setRadius(Number(paramRad) || 10);
    if (paramQ !== null) setQueryTerm(paramQ);
  }, [searchParams, setCity, setRadius]);

  const rad = Number(state.radius) || 10;

  const locationOptions = useMemo(() => {
    const exists = state.ukLocations.some((l) => l.city === state.city);
    if (exists || !state.city) return state.ukLocations;
    const prefixMatch = state.ukLocations.find((l) =>
      l.city.toLowerCase().startsWith(String(state.city).trim().toLowerCase())
    );
    return [
      {
        city: state.city,
        tag: 'Selected hub',
        lat: prefixMatch?.lat,
        lng: prefixMatch?.lng,
      },
      ...state.ukLocations,
    ];
  }, [state.ukLocations, state.city]);

  // Traders inside the radius, before the attribute filters. Used for the
  // per-accreditation counts so the numbers don't collapse as boxes are ticked.
  const inRadius = useMemo(
    () => state.traders.filter((t) => t.distance <= rad),
    [state.traders, rad]
  );

  const accreditationCounts = useMemo(() => {
    const counts = {};
    ACCREDITATIONS.forEach((a) => {
      counts[a.id] = inRadius.filter((t) => a.match.test(t.cert || '')).length;
    });
    return counts;
  }, [inRadius]);

  const { list, usedFallback } = useMemo(() => {
    const kw = queryTerm.trim().toLowerCase();
    const filtered = inRadius
      .filter((t) => !verifiedOnly || t.verified)
      .filter((t) => matchesAccreditation(t, accreditations))
      .filter((t) => !minRating || (t.reviews > 0 && t.rating >= minRating))
      .filter((t) => !fastReply || t.avgReplyMins <= FAST_REPLY_MINS)
      .filter((t) => accountType === 'all' || t.accountType === accountType);

    const exactList = filtered.filter(
      (t) =>
        !kw ||
        (t.name || '').toLowerCase().includes(kw) ||
        (t.category || '').toLowerCase().includes(kw) ||
        (t.bio || '').toLowerCase().includes(kw)
    );

    // No keyword hits: show the other matching tradespeople, and tell the user.
    const fallback = Boolean(kw) && exactList.length === 0 && filtered.length > 0;
    const baseList = fallback ? filtered : exactList;

    const ranked = baseList.map((t) => ({
      ...t,
      rankScore: computeAIScore(t, rad, queryTerm).pct,
    }));

    if (sortMode === 'recommended') ranked.sort((a, b) => b.rankScore - a.rankScore);
    else if (sortMode === 'distance') ranked.sort((a, b) => a.distance - b.distance);
    else if (sortMode === 'callout') ranked.sort((a, b) => parseCalloutNumber(a.callout) - parseCalloutNumber(b.callout));
    else ranked.sort((a, b) => b.rating - a.rating);

    return { list: ranked, usedFallback: fallback };
  }, [inRadius, rad, verifiedOnly, accreditations, minRating, fastReply, queryTerm, sortMode, accountType]);

  const selectedTrader = list.find((t) => t.id === selectedPin) || list[0];

  const toggleAccreditation = (id) =>
    setAccreditations((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const activeFilters = [
    queryTerm.trim() && {
      key: 'q',
      label: `“${queryTerm.trim()}”`,
      clear: () => setQueryTerm(''),
    },
    ...accreditations.map((id) => ({
      key: `acc-${id}`,
      label: ACCREDITATIONS.find((a) => a.id === id)?.label || id,
      clear: () => toggleAccreditation(id),
    })),
    minRating > 0 && {
      key: 'rating',
      label: `${minRating}+ rating`,
      clear: () => setMinRating(0),
    },
    verifiedOnly && {
      key: 'verified',
      label: 'Verified only',
      clear: () => setVerifiedOnly(false),
    },
    accountType !== 'all' && {
      key: 'type',
      label: t(accountType === 'company' ? 'customer.filter.companies' : 'customer.filter.soleTraders'),
      clear: () => setAccountType('all'),
    },
    fastReply && {
      key: 'reply',
      label: `Replies within ${FAST_REPLY_MINS} mins`,
      clear: () => setFastReply(false),
    },
  ].filter(Boolean);

  const resetFilters = () => {
    setQueryTerm('');
    setAccreditations([]);
    setMinRating(0);
    setVerifiedOnly(false);
    setFastReply(false);
    setAccountType('all');
    setRadius(DEFAULT_RADIUS);
  };

  const canReset = activeFilters.length > 0 || rad !== DEFAULT_RADIUS;
  const radiusFill = ((rad - RADIUS_MIN) / (RADIUS_MAX - RADIUS_MIN)) * 100;
  const resultNoun = list.length === 1 ? 'tradesperson' : 'tradespeople';

  const handleDetectGps = () => {
    detectNearestUKHub(
      state.ukLocations,
      (city) => {
        setCity(city);
        showToast(`GPS matched ${city}`);
      },
      (fallbackCity, msg) => {
        setCity(fallbackCity);
        showToast(msg);
      }
    );
  };

  return (
    <PublicInnerLayout
      showStrip
      stripText="Homeowners compare checked UK tradespeople and request written GBP quotes free."
      stripLinkText="List your business"
      stripLinkTo={ROUTES.PRICING}
      showLanguageSwitcher
      footerLinks={[
        { to: ROUTES.HOME, label: 'Directory Home' },
        { to: ROUTES.PRICING, label: 'Pricing' },
        { to: ROUTES.TRUST_SAFETY, label: 'Trust and Safety' },
      ]}
    >
      <div className="lw-search-page">
        <section className="lw-search-header-band">
          <div className="lw-container lw-search-header-row">
            <div>
              <h1 className="lw-search-title">
                {queryTerm.trim() || 'Vetted UK tradespeople'} near {state.city}
              </h1>
              <p className="lw-search-sub">
                {list.length} {resultNoun} within {rad} miles
                {activeFilters.length > 0 &&
                  ` · ${activeFilters.length} filter${activeFilters.length === 1 ? '' : 's'} applied`}
              </p>
            </div>
            <div className="lw-search-controls">
              <div className="lw-segmented" role="group" aria-label="View mode">
                <button
                  type="button"
                  className={`lw-seg-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  <ListIcon size={16} />
                  <span>List view</span>
                </button>
                <button
                  type="button"
                  className={`lw-seg-btn ${viewMode === 'map' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('map')}
                >
                  <PinIcon size={16} />
                  <span>Map view</span>
                </button>
              </div>
              <CustomSelect
                id="sortResultsSelect"
                ariaLabel="Sort results"
                alignRight
                value={sortMode}
                onChange={setSortMode}
                options={[
                  { value: 'recommended', label: 'Sort: Recommended' },
                  { value: 'rating', label: 'Sort: Highest rating' },
                  { value: 'distance', label: 'Sort: Closest distance' },
                  { value: 'callout', label: 'Sort: Lowest call-out' },
                ]}
              />
            </div>
          </div>
        </section>

        <main className="lw-container">
          <div className="search-layout">
            <button
              type="button"
              className="lw-filter-toggle"
              aria-expanded={filtersOpen}
              aria-controls="searchFilters"
              onClick={() => setFiltersOpen((o) => !o)}
            >
              <SlidersIcon size={16} />
              <span>Filters</span>
              {activeFilters.length > 0 && (
                <span className="lw-filter-count">{activeFilters.length}</span>
              )}
              <span className={`lw-filter-toggle-chev ${filtersOpen ? 'is-open' : ''}`}>
                <ChevronDownIcon size={16} />
              </span>
            </button>

            <aside
              id="searchFilters"
              className={`filter-card ${filtersOpen ? 'is-open' : ''}`}
              aria-label="Search filters"
            >
              <div className="filter-head">
                <h2 className="filter-head-title">
                  <SlidersIcon size={16} />
                  <span>Filters</span>
                  {activeFilters.length > 0 && (
                    <span className="lw-filter-count">{activeFilters.length}</span>
                  )}
                </h2>
                <button
                  type="button"
                  className="filter-reset"
                  onClick={resetFilters}
                  disabled={!canReset}
                >
                  Reset all
                </button>
              </div>

              <div className="filter-group">
                <label htmlFor="hubSelect" className="filter-title">
                  Location
                </label>
                <CustomSelect
                  id="hubSelect"
                  ariaLabel="Location"
                  value={state.city}
                  onChange={setCity}
                  options={locationOptions.map((l) => ({
                    value: l.city,
                    label: l.city,
                    tag: l.tag,
                  }))}
                />
                <button type="button" className="filter-link-btn" onClick={handleDetectGps}>
                  <PinIcon size={14} />
                  <span>Use my current location</span>
                </button>
              </div>

              <div className="filter-group">
                <div className="filter-title-row">
                  <label htmlFor="radiusRange" className="filter-title">
                    Distance
                  </label>
                  <span className="filter-value">Within {rad} mi</span>
                </div>
                <input
                  id="radiusRange"
                  type="range"
                  className="lw-range"
                  min={RADIUS_MIN}
                  max={RADIUS_MAX}
                  value={rad}
                  aria-valuetext={`${rad} miles`}
                  style={{ '--fill': `${radiusFill}%` }}
                  onChange={(e) => setRadius(Number(e.target.value))}
                />
                <div className="lw-range-scale" aria-hidden="true">
                  <span>{RADIUS_MIN} mi</span>
                  <span>{RADIUS_MAX} mi</span>
                </div>
                <div className="lw-radius-row" role="group" aria-label="Distance presets">
                  {RADIUS_PRESETS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`lw-radius-chip ${rad === r ? 'is-active' : ''}`}
                      aria-pressed={rad === r}
                      onClick={() => setRadius(r)}
                    >
                      {r} mi
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <label htmlFor="serviceKeyword" className="filter-title">
                  Trade or service
                </label>
                <div className="lw-input-icon">
                  <SearchIcon size={16} />
                  <input
                    id="serviceKeyword"
                    type="text"
                    className="lw-input"
                    value={queryTerm}
                    onChange={(e) => setQueryTerm(e.target.value)}
                    placeholder="e.g. boiler repair"
                    autoComplete="off"
                  />
                  {queryTerm && (
                    <button
                      type="button"
                      className="lw-input-clear"
                      aria-label="Clear trade or service"
                      onClick={() => setQueryTerm('')}
                    >
                      <XIcon size={14} />
                    </button>
                  )}
                </div>
                <div className="lw-quick-trades" role="group" aria-label="Popular trades">
                  {QUICK_TRADES.map((trade) => {
                    const active = queryTerm.trim().toLowerCase() === trade.toLowerCase();
                    return (
                      <button
                        key={trade}
                        type="button"
                        className={`lw-quick-trade ${active ? 'is-active' : ''}`}
                        aria-pressed={active}
                        onClick={() => setQueryTerm(active ? '' : trade)}
                      >
                        {trade}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="filter-group">
                <span className="filter-title" id="typeLabel">
                  {t('customer.filter.accountType')}
                </span>
                <div className="lw-filter-seg" role="radiogroup" aria-labelledby="typeLabel">
                  {ACCOUNT_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={accountType === opt.value}
                      className={`lw-filter-seg-btn ${accountType === opt.value ? 'is-active' : ''}`}
                      onClick={() => setAccountType(opt.value)}
                    >
                      <span>{t(opt.value === 'all' ? 'customer.filter.all' : opt.value === 'company' ? 'customer.filter.companies' : 'customer.filter.soleTraders')}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <span className="filter-title" id="ratingLabel">
                  Customer rating
                </span>
                <div className="lw-filter-seg" role="radiogroup" aria-labelledby="ratingLabel">
                  {RATING_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={minRating === opt.value}
                      className={`lw-filter-seg-btn ${minRating === opt.value ? 'is-active' : ''}`}
                      onClick={() => setMinRating(opt.value)}
                    >
                      {opt.value > 0 && <StarFilledIcon size={12} />}
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group" role="group" aria-labelledby="accLabel">
                <span className="filter-title" id="accLabel">Accreditations</span>
                <div className="lw-filter-options">
                  {ACCREDITATIONS.map((a) => {
                    const count = accreditationCounts[a.id] || 0;
                    return (
                      <label
                        key={a.id}
                        className={`lw-check-filter ${count === 0 ? 'is-empty' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={accreditations.includes(a.id)}
                          onChange={() => toggleAccreditation(a.id)}
                        />
                        <span className="lw-check-label">{a.label}</span>
                        <span className="lw-check-count">{count}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="filter-group" role="group" aria-labelledby="trustLabel">
                <span className="filter-title" id="trustLabel">Trust and response</span>
                <div className="lw-filter-options">
                  <label className="lw-switch-filter">
                    <span className="lw-check-label">
                      <span>Verified businesses only</span>
                      <small>ID, insurance and certificates checked</small>
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={verifiedOnly}
                      onChange={(e) => setVerifiedOnly(e.target.checked)}
                    />
                  </label>
                  <label className="lw-switch-filter">
                    <span className="lw-check-label">
                      <span>Fast responders</span>
                      <small>Usually reply within {FAST_REPLY_MINS} mins</small>
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={fastReply}
                      onChange={(e) => setFastReply(e.target.checked)}
                    />
                  </label>
                </div>
              </div>

              <div className="filter-cta">
                <p>Free and no obligation. Compare written quotes in GBP.</p>
                <Link
                  to={list[0] ? `/request-quote?trader=${list[0].id}` : '/request-quote'}
                  className="lw-btn lw-btn-primary"
                  style={{ width: '100%' }}
                >
                  Request written quote
                </Link>
                <button
                  type="button"
                  className="lw-btn lw-btn-outline lw-filter-done"
                  onClick={() => setFiltersOpen(false)}
                >
                  Show {list.length} {resultNoun}
                </button>
              </div>
            </aside>

            <section aria-label="Search results">
              {activeFilters.length > 0 && (
                <div className="lw-active-filters" aria-label="Active filters">
                  {activeFilters.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className="lw-active-chip"
                      onClick={f.clear}
                      aria-label={`Remove filter ${f.label}`}
                    >
                      <span>{f.label}</span>
                      <XIcon size={12} />
                    </button>
                  ))}
                  <button type="button" className="lw-active-clear" onClick={resetFilters}>
                    Clear all
                  </button>
                </div>
              )}

              {usedFallback && (
                <div className="lw-fallback-note" role="status">
                  <strong>No exact matches for “{queryTerm.trim()}” near {state.city}.</strong>
                  <span>
                    Showing other tradespeople within {rad} miles who match your filters.
                  </span>
                </div>
              )}

              {!list.length ? (
                <div className="lw-card lw-empty-results">
                  <h3>No tradespeople match these filters</h3>
                  <p>
                    Try widening the distance or removing a filter. Nothing matched within{' '}
                    {rad} miles of {state.city}.
                  </p>
                  <div className="lw-empty-actions">
                    {rad < RADIUS_MAX && (
                      <button
                        type="button"
                        className="lw-btn lw-btn-primary"
                        onClick={() => setRadius(RADIUS_MAX)}
                      >
                        Search within {RADIUS_MAX} miles
                      </button>
                    )}
                    {canReset && (
                      <button type="button" className="lw-btn lw-btn-outline" onClick={resetFilters}>
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>
              ) : viewMode === 'list' ? (
                list.map((b, idx) => (
                  <article
                    key={b.id}
                    className="lw-listing-card"
                  >
                    <Link
                      to={`${ROUTES.TRADER_PROFILE}?id=${b.id}`}
                      className="lw-listing-media"
                    >
                      <img
                        src={getTraderThumb(b)}
                        alt={b.name}
                        width={220}
                        height={210}
                        className="lw-listing-thumb"
                      />
                    </Link>

                    <div className="lw-listing-body">
                      <div>
                        <div className="lw-listing-eyebrow">
                          {b.category && <span className="lw-listing-cat">{b.category}</span>}
                          {idx === 0 && sortMode === 'recommended' && !usedFallback && (
                            <span className="lw-top-badge">Best match</span>
                          )}
                        </div>
                        <div className="lw-listing-title-row">
                          <Link
                            to={`${ROUTES.TRADER_PROFILE}?id=${b.id}`}
                            className="lw-listing-name"
                          >
                            {b.name}
                          </Link>
                          {b.verified && (
                            <span title="Verified UK Business" style={{ display: 'inline-flex' }}>
                              <VerifiedSealIcon size={16} />
                            </span>
                          )}
                          {b.cert && <span className="lw-badge paid">{b.cert}</span>}
                          <AccountTypeBadge trader={b} />
                        </div>

                        <div className="lw-listing-meta">
                          {b.reviews > 0 ? (
                            <>
                              <span className="lw-rating-chip">
                                <span>{b.rating.toFixed(2)}</span>
                                <StarFilledIcon size={12} />
                              </span>
                              <span className="lw-review-count">
                                {b.reviews} {b.reviews === 1 ? 'review' : 'reviews'}
                              </span>
                            </>
                          ) : (
                            <span className="lw-new-chip">New listing</span>
                          )}
                          <span className="lw-meta-chip">
                            <PinIcon size={16} />
                            <span>{b.distance} miles ({b.area})</span>
                          </span>
                          <span className="lw-meta-chip">
                            <ClockIcon size={16} />
                            <span>{b.avgReplyMins} mins avg reply</span>
                          </span>
                        </div>

                        <p className="lw-listing-bio">{b.bio}</p>
                      </div>

                      <div className="lw-listing-facts">
                        <span>
                          <BriefcaseIcon size={16} />
                          <span>Call-out {b.callout}</span>
                        </span>
                        <span>
                          <ShieldIcon size={16} />
                          <span>{b.insurance || '£5M Public Liability'}</span>
                        </span>
                        <span>
                          <CheckIcon size={16} />
                          <span>Written quotes</span>
                        </span>
                      </div>
                    </div>

                    <div className="lw-listing-actions">
                      <Link
                        to={`/request-quote?trader=${b.id}`}
                        className={`lw-btn ${idx === 0 ? 'lw-btn-primary' : 'lw-btn-outline'}`}
                      >
                        Request Quote
                      </Link>
                      <Link
                        to={`${ROUTES.TRADER_PROFILE}?id=${b.id}`}
                        className="lw-btn lw-btn-outline"
                      >
                        View Profile
                      </Link>
                    </div>
                  </article>
                ))
              ) : (
                <div className="lw-map-workspace">
                  <div className="map-split">
                    <OpenStreetMapView
                      city={state.city}
                      locations={locationOptions}
                      radiusMiles={rad}
                      traders={list}
                      selectedId={selectedTrader?.id}
                      onSelectTrader={setSelectedPin}
                    />

                    {selectedTrader && (
                      <aside className="lw-map-spotlight" aria-label="Selected business details">
                        <Link
                          to={`${ROUTES.TRADER_PROFILE}?id=${selectedTrader.id}`}
                          className="lw-spotlight-media"
                        >
                          <img
                            src={getTraderThumb(selectedTrader)}
                            alt={selectedTrader.name}
                            width={360}
                            height={156}
                            className="lw-spotlight-thumb"
                          />
                        </Link>

                        <div className="lw-spotlight-body">
                          <div className="lw-spotlight-tags">
                            <span className="lw-spotlight-cat">{selectedTrader.category}</span>
                            {selectedTrader.cert && (
                              <span className="lw-badge paid">{selectedTrader.cert}</span>
                            )}
                            <AccountTypeBadge trader={selectedTrader} />
                            {selectedTrader.verified && (
                              <span title="Verified UK Business" style={{ display: 'inline-flex' }}>
                                <VerifiedSealIcon size={16} />
                              </span>
                            )}
                          </div>

                          <Link
                            to={`${ROUTES.TRADER_PROFILE}?id=${selectedTrader.id}`}
                            className="lw-spotlight-name"
                          >
                            {selectedTrader.name}
                          </Link>

                          <div className="lw-spotlight-loc">
                            <PinIcon size={15} />
                            <span>
                              {selectedTrader.area} &middot; {selectedTrader.distance} miles away
                            </span>
                          </div>

                          <div className="lw-spotlight-metrics">
                            <div className="lw-spotlight-stat">
                              <span className="lw-stat-val">
                                {selectedTrader.rating.toFixed(2)} &#9733;
                              </span>
                              <span className="lw-stat-label">
                                {selectedTrader.reviews} reviews
                              </span>
                            </div>
                            <div className="lw-spotlight-stat">
                              <span className="lw-stat-val">{selectedTrader.callout}</span>
                              <span className="lw-stat-label">Call-out fee</span>
                            </div>
                            <div className="lw-spotlight-stat">
                              <span className="lw-stat-val">{selectedTrader.avgReplyMins} mins</span>
                              <span className="lw-stat-label">Avg reply</span>
                            </div>
                          </div>

                          <p className="lw-spotlight-bio">{selectedTrader.bio}</p>

                          <div className="lw-spotlight-assurance">
                            <ShieldIcon size={15} />
                            <span>
                              {selectedTrader.insurance || '£5M Public Liability'} &middot; Written quotes
                            </span>
                          </div>
                        </div>

                        <div className="lw-spotlight-actions">
                          <Link
                            to={`/request-quote?trader=${selectedTrader.id}`}
                            className="lw-btn lw-btn-primary"
                          >
                            Request Quote
                          </Link>
                          <Link
                            to={`${ROUTES.TRADER_PROFILE}?id=${selectedTrader.id}`}
                            className="lw-btn lw-btn-outline"
                          >
                            Full Profile
                          </Link>
                        </div>
                      </aside>
                    )}
                  </div>

                  <div className="lw-map-tray" aria-label="Tradespeople on map">
                    <div className="lw-map-tray-head">
                      <h2 className="lw-map-tray-title">
                        Tradespeople in map area ({list.length})
                      </h2>
                      <span className="lw-map-tray-hint">
                        Click a business or price pin to focus
                      </span>
                    </div>
                    <div className="lw-map-tray-grid">
                      {list.map((b) => {
                        const isSelected = selectedTrader?.id === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            className={`lw-map-mini-card ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => setSelectedPin(b.id)}
                          >
                            <img
                              src={getTraderThumb(b)}
                              alt=""
                              width={52}
                              height={52}
                              className="lw-mini-thumb"
                            />
                            <div className="lw-mini-info">
                              <div className="lw-mini-name-row">
                                <span className="lw-mini-name">{b.name}</span>
                                {b.verified && <VerifiedSealIcon size={14} />}
                              </div>
                              <div className="lw-mini-area">
                                {b.area} &middot; {b.distance} mi
                              </div>
                              <div className="lw-mini-meta">
                                <span className="lw-rating-chip">
                                  <span>{b.rating.toFixed(2)}</span>
                                  <StarFilledIcon size={11} />
                                </span>
                                <span className="lw-mini-reviews">
                                  {b.reviews} reviews
                                </span>
                              </div>
                            </div>
                            <div className="lw-mini-price">
                              <span className="lw-mini-callout">{b.callout}</span>
                              <span className="lw-mini-price-sub">Call-out</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </PublicInnerLayout>
  );
}
