import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import { ListIcon, PinIcon, XIcon } from '../components/Icons';
import SearchFiltersSidebar from '../components/search/SearchFiltersSidebar';
import SearchMapWorkspace from '../components/search/SearchMapWorkspace';
import SearchResultCard from '../components/search/SearchResultCard';
import {
  ACCREDITATIONS,
  DEFAULT_RADIUS,
  FAST_REPLY_MINS,
  RADIUS_MAX,
  matchesAccreditation,
  parseCalloutNumber,
} from '../components/search/searchUtils';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import { computeAIScore } from '../services/aiMatchService';
import { traderMatchesTerm } from '../services/categoryService';
import { detectNearestUKHub } from '../utils/geolocation';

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

  const selectedTrader = list.find((tr) => tr.id === selectedPin) || list[0];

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

  return (
    <PublicInnerLayout
      showStrip
      stripText="Homeowners compare checked UK tradespeople and request written GBP quotes free."
      stripLinkText="List your business"
      stripLinkTo={ROUTES.PRICING}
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
                  { value: 'distance', label: 'Sort: Nearest first' },
                  { value: 'rating', label: 'Sort: Highest rated' },
                  { value: 'callout', label: 'Sort: Lowest call-out' },
                ]}
              />
            </div>
          </div>
        </section>

        <main className="lw-container">
          <div className="search-layout">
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
              firstTraderId={list[0]?.id}
              resultCount={list.length}
              resultNoun={resultNoun}
              t={t}
            />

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
                  <button
                    type="button"
                    className="lw-active-clear"
                    onClick={resetFilters}
                  >
                    Clear all
                  </button>
                </div>
              )}

              {usedFallback && (
                <div className="lw-fallback-note" role="status">
                  <strong>
                    No exact matches for “{queryTerm.trim()}” near {state.city}.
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
                list.map((b, idx) => (
                  <SearchResultCard
                    key={b.id}
                    trader={b}
                    isBestMatch={idx === 0 && sortMode === 'recommended' && !usedFallback}
                  />
                ))
              ) : (
                <SearchMapWorkspace
                  city={state.city}
                  locationOptions={locationOptions}
                  radiusMiles={rad}
                  list={list}
                  selectedTrader={selectedTrader}
                  onSelectPin={setSelectedPin}
                />
              )}
            </section>
          </div>
        </main>
      </div>
    </PublicInnerLayout>
  );
}
