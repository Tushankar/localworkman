import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import { ListIcon, PinIcon, SlidersIcon, XIcon } from '../components/Icons';
import SearchFiltersSidebar from '../components/search/SearchFiltersSidebar';
import SearchMapRail from '../components/search/SearchMapRail';
import SearchMapWorkspace from '../components/search/SearchMapWorkspace';
import SearchResultCard from '../components/search/SearchResultCard';
import {
  ACCREDITATIONS,
  DEFAULT_RADIUS,
  FAST_REPLY_MINS,
  RADIUS_MAX,
  SORT_NOTES,
  matchesAccreditation,
  nextRadiusPreset,
  parseCalloutNumber,
} from '../components/search/searchUtils';
import { ROUTES, searchPath } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import { useStickyColumns } from '../portal/useStickyColumns';
import { computeAIScore } from '../services/aiMatchService';
import { traderMatchesTerm } from '../services/categoryService';
import { detectNearestUKHub } from '../utils/geolocation';

// The map column beside the list only fits when the page is wide enough
const RAIL_QUERY = '(min-width: 1320px)';

function useMediaQuery(query) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, setCity, setRadius, showToast, t } = useMarketplace();
  const typeParam = searchParams.get('type');
  const accountType =
    typeParam === 'sole_trader' || typeParam === 'company' ? typeParam : 'all';

  const setAccountType = useCallback(
    (value) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === 'all') next.delete('type');
          else next.set('type', value);
          return next;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  const [queryTerm, setQueryTerm] = useState(searchParams.get('q') || '');
  const [viewMode, setViewMode] = useState(
    searchParams.get('view') === 'map' ? 'map' : 'list'
  );
  const [sortMode, setSortMode] = useState('recommended');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [accreditations, setAccreditations] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [fastReply, setFastReply] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // null = no card open; undefined = default to the first result
  const [selectedPin, setSelectedPin] = useState(undefined);
  const wide = useMediaQuery(RAIL_QUERY);
  const layoutRef = useRef(null);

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

  const inRadius = useMemo(
    () => state.traders.filter((t) => t.distance <= rad),
    [state.traders, rad]
  );

  const accreditationCounts = useMemo(() => {
    const counts = {};
    ACCREDITATIONS.forEach((a) => {
      counts[a.id] = inRadius.filter((tr) => a.match.test(tr.cert || '')).length;
    });
    return counts;
  }, [inRadius]);

  const { list, usedFallback } = useMemo(() => {
    const kw = queryTerm.trim().toLowerCase();
    const filtered = inRadius
      .filter((tr) => !verifiedOnly || tr.verified)
      .filter((tr) => matchesAccreditation(tr, accreditations))
      .filter((tr) => !minRating || (tr.reviews > 0 && tr.rating >= minRating))
      .filter((tr) => !fastReply || tr.avgReplyMins <= FAST_REPLY_MINS)
      .filter((tr) => accountType === 'all' || tr.accountType === accountType);

    // Matches the trader's admin-managed categories, their sub-services and group
    // names, so homepage and footer links ("Gas Safe Plumbers") find real traders
    const exactList = filtered.filter((tr) => !kw || traderMatchesTerm(state, tr, kw));

    const fallback = Boolean(kw) && exactList.length === 0 && filtered.length > 0;
    const baseList = fallback ? filtered : exactList;

    const ranked = baseList.map((tr) => ({
      ...tr,
      rankScore: computeAIScore(tr, rad, queryTerm).pct,
    }));

    if (sortMode === 'recommended') ranked.sort((a, b) => b.rankScore - a.rankScore);
    else if (sortMode === 'distance') ranked.sort((a, b) => a.distance - b.distance);
    else if (sortMode === 'callout') {
      ranked.sort((a, b) => parseCalloutNumber(a.callout) - parseCalloutNumber(b.callout));
    } else {
      ranked.sort((a, b) => b.rating - a.rating);
    }

    return { list: ranked, usedFallback: fallback };
  }, [state, inRadius, rad, verifiedOnly, accreditations, minRating, fastReply, queryTerm, sortMode, accountType]);

  const selectedTrader =
    selectedPin === null ? null : list.find((tr) => tr.id === selectedPin) || list[0] || null;

  const openMap = useCallback((traderId) => {
    if (traderId) setSelectedPin(traderId);
    setViewMode('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showRail = wide && viewMode === 'list' && list.length > 0;
  useStickyColumns(layoutRef, `${viewMode}-${list.length}-${showRail}`, '.lw-header');

  const toggleAccreditation = useCallback(
    (id) =>
      setAccreditations((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      ),
    []
  );

  const activeFilters = useMemo(
    () =>
      [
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
          label: t(
            accountType === 'company'
              ? 'customer.filter.companies'
              : 'customer.filter.soleTraders'
          ),
          clear: () => setAccountType('all'),
        },
        fastReply && {
          key: 'reply',
          label: `Replies within ${FAST_REPLY_MINS} mins`,
          clear: () => setFastReply(false),
        },
      ].filter(Boolean),
    [queryTerm, accreditations, minRating, verifiedOnly, accountType, fastReply, t, toggleAccreditation, setAccountType]
  );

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

  // One-tap filters shown under the title; each mirrors a control in the sidebar
  const quickChips = [
    {
      key: 'rating',
      label: 'Rated 4.5 and above',
      on: minRating === 4.5,
      toggle: () => setMinRating(minRating === 4.5 ? 0 : 4.5),
    },
    {
      key: 'acc-gas-safe',
      label: 'Gas Safe registered',
      on: accreditations.includes('gas-safe'),
      toggle: () => toggleAccreditation('gas-safe'),
    },
    {
      key: 'verified',
      label: 'Verified only',
      on: verifiedOnly,
      toggle: () => setVerifiedOnly((v) => !v),
    },
    {
      key: 'reply',
      label: `Replies within ${FAST_REPLY_MINS} min`,
      on: fastReply,
      toggle: () => setFastReply((v) => !v),
    },
    {
      key: 'type',
      label: t('customer.filter.companies'),
      on: accountType === 'company',
      toggle: () => setAccountType(accountType === 'company' ? 'all' : 'company'),
    },
  ];
  const quickOnKeys = new Set(quickChips.filter((c) => c.on).map((c) => c.key));
  const otherFilters = activeFilters.filter((f) => !quickOnKeys.has(f.key));

  const term = queryTerm.trim();
  const widenTo = nextRadiusPreset(rad);
  const sortOptions = [
    { value: 'recommended', label: 'Recommended' },
    { value: 'distance', label: 'Nearest first' },
    { value: 'rating', label: 'Highest rated' },
    { value: 'callout', label: 'Lowest call-out' },
  ];

  return (
    <PublicInnerLayout
      showStrip
      stripText="Homeowners compare checked UK tradespeople and request written GBP quotes free."
      stripLinkText="List your business"
      stripLinkTo={ROUTES.PRICING}
    >
      <div className="lw-search-page">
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
              <Link to={searchPath({ city: state.city })}>{state.city}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{term ? capitalise(term) : 'All trades'}</span>
            </nav>

            <div className="lw-search-header-row">
              <div className="lw-search-hero-copy">
                <h1 className="lw-hero-h1 lw-search-title">
                  {term ? capitalise(term) : 'Vetted tradespeople'} near {state.city}
                </h1>
                <p className="lw-hero-lead lw-search-sub">
                  {list.length} {list.length === 1 ? 'result' : 'results'} within {rad} miles of{' '}
                  {state.city}
                  {activeFilters.length > 0 &&
                    `, ${activeFilters.length} filter${activeFilters.length === 1 ? '' : 's'} applied`}
                  .
                </p>
              </div>

              <div className="lw-search-controls">
                <button
                  type="button"
                  className="lw-filter-toggle"
                  aria-expanded={filtersOpen}
                  aria-controls="searchFilters"
                  onClick={() => setFiltersOpen(true)}
                >
                  <SlidersIcon size={16} />
                  <span>Filters</span>
                  {activeFilters.length > 0 && (
                    <span className="lw-filter-count">{activeFilters.length}</span>
                  )}
                </button>
                <div className="lw-segmented" role="group" aria-label="View">
                  <button
                    type="button"
                    className={`lw-seg-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                    aria-pressed={viewMode === 'list'}
                    onClick={() => setViewMode('list')}
                  >
                    <ListIcon size={15} />
                    <span>List</span>
                  </button>
                  <button
                    type="button"
                    className={`lw-seg-btn ${viewMode === 'map' ? 'is-active' : ''}`}
                    aria-pressed={viewMode === 'map'}
                    onClick={() => setViewMode('map')}
                  >
                    <PinIcon size={15} />
                    <span>Map</span>
                  </button>
                </div>
                <div className="lw-sort">
                  <span className="lw-sort-label" aria-hidden="true">
                    Sort
                  </span>
                  <CustomSelect
                    id="sortResultsSelect"
                    ariaLabel="Sort results"
                    alignRight
                    value={sortMode}
                    onChange={setSortMode}
                    options={sortOptions}
                  />
                </div>
              </div>
            </div>

            <div className="lw-quick-filters" role="group" aria-label="Quick filters">
              {rad !== DEFAULT_RADIUS ? (
                <button
                  type="button"
                  className="lw-chip is-on"
                  onClick={() => setRadius(DEFAULT_RADIUS)}
                  aria-label={`Within ${rad} miles. Reset distance to ${DEFAULT_RADIUS} miles`}
                >
                  <span>Within {rad} mi</span>
                  <XIcon size={12} />
                </button>
              ) : (
                <span className="lw-chip is-on is-static">Within {rad} mi</span>
              )}
              {quickChips.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`lw-chip ${c.on ? 'is-on' : ''}`}
                  aria-pressed={c.on}
                  onClick={c.toggle}
                >
                  {c.label}
                </button>
              ))}
              {otherFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className="lw-chip is-on"
                  onClick={f.clear}
                  aria-label={`Remove filter ${f.label}`}
                >
                  <span>{f.label}</span>
                  <XIcon size={12} />
                </button>
              ))}
              {canReset && (
                <button type="button" className="lw-active-clear" onClick={resetFilters}>
                  Clear all
                </button>
              )}
            </div>
          </div>
        </section>

        <main className="lw-container">
          <div
            ref={layoutRef}
            className={`search-layout ${showRail ? 'has-rail' : ''} ${viewMode === 'map' ? 'is-map' : ''}`}
          >
            <SearchFiltersSidebar
              filtersOpen={filtersOpen}
              onToggleFilters={setFiltersOpen}
              activeFiltersCount={activeFilters.length}
              canReset={canReset}
              onResetFilters={resetFilters}
              city={state.city}
              onCityChange={setCity}
              locationOptions={locationOptions}
              onDetectGps={handleDetectGps}
              rad={rad}
              onRadiusChange={setRadius}
              queryTerm={queryTerm}
              onQueryTermChange={setQueryTerm}
              accountType={accountType}
              onAccountTypeChange={setAccountType}
              minRating={minRating}
              onMinRatingChange={setMinRating}
              accreditations={accreditations}
              accreditationCounts={accreditationCounts}
              onToggleAccreditation={toggleAccreditation}
              verifiedOnly={verifiedOnly}
              onVerifiedOnlyChange={setVerifiedOnly}
              fastReply={fastReply}
              onFastReplyChange={setFastReply}
              resultCount={list.length}
              resultNoun={resultNoun}
              t={t}
            />

            <section className="lw-results-col" aria-label="Search results">
              {usedFallback && (
                <div className="lw-fallback-note" role="status">
                  <strong>
                    No exact matches for “{term}” near {state.city}.
                  </strong>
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
                      <button
                        type="button"
                        className="lw-btn lw-btn-outline"
                        onClick={resetFilters}
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>
              ) : viewMode === 'list' ? (
                <div className="lw-results">
                  <div className="lw-results-bar">
                    <span>
                      Showing <strong>1 to {list.length}</strong> of {list.length}
                    </span>
                    <span>{SORT_NOTES[sortMode]}</span>
                  </div>
                  {list.map((b, idx) => (
                    <SearchResultCard
                      key={b.id}
                      trader={b}
                      index={idx}
                      isBestMatch={idx === 0 && sortMode === 'recommended' && !usedFallback}
                    />
                  ))}
                  <div className="lw-results-foot">
                    <p>
                      That is everyone within {rad} miles of {state.city}.
                    </p>
                    {widenTo && (
                      <button
                        type="button"
                        className="lw-btn lw-btn-outline lw-btn-sm"
                        onClick={() => setRadius(widenTo)}
                      >
                        Widen search to {widenTo} miles
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <SearchMapWorkspace
                  city={state.city}
                  locationOptions={locationOptions}
                  radiusMiles={rad}
                  list={list}
                  selectedTrader={selectedTrader}
                  onSelectPin={setSelectedPin}
                  widenTo={widenTo}
                  onWiden={() => setRadius(widenTo)}
                />
              )}
            </section>

            {showRail && (
              <SearchMapRail
                city={state.city}
                locationOptions={locationOptions}
                radiusMiles={rad}
                list={list}
                onOpenMap={openMap}
              />
            )}
          </div>
        </main>
      </div>
    </PublicInnerLayout>
  );
}
