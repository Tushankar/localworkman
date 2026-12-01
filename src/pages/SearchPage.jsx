import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import bannerCctv from '../assets/uk_banner_cctv.jpg';
import bannerInteriors from '../assets/uk_banner_interiors.jpg';
import bannerRemovals from '../assets/uk_banner_removals.jpg';
import tileRepairs from '../assets/uk_tile_repairs.jpg';
import {
  BriefcaseIcon,
  ClockIcon,
  ListIcon,
  PinIcon,
  ShieldIcon,
  StarFilledIcon,
  VerifiedSealIcon,
} from '../components/Icons';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import OpenStreetMapView from '../components/OpenStreetMapView';
import CustomSelect from '../components/CustomSelect';
import { computeAIScore } from '../services/aiMatchService';
import { detectNearestUKHub } from '../utils/geolocation';

const RADIUS_PRESETS = [1, 3, 5, 10, 25, 50];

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
  const [searchParams] = useSearchParams();
  const { state, setCity, setRadius, showToast } = useMarketplace();

  const [queryTerm, setQueryTerm] = useState(searchParams.get('q') || '');
  const [viewMode, setViewMode] = useState(searchParams.get('view') === 'map' ? 'map' : 'list');
  const [sortMode, setSortMode] = useState('recommended');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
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

  const list = useMemo(() => {
    const kw = queryTerm.trim().toLowerCase();
    const exactList = state.traders
      .filter((t) => t.distance <= rad)
      .filter((t) => !verifiedOnly || t.verified)
      .filter(
        (t) =>
          !kw ||
          (t.name || '').toLowerCase().includes(kw) ||
          (t.category || '').toLowerCase().includes(kw) ||
          (t.bio || '').toLowerCase().includes(kw)
      );

    const usedFallback = kw && exactList.length === 0;
    const baseList = usedFallback
      ? state.traders.filter(
          (t) => t.distance <= rad && (!verifiedOnly || t.verified)
        )
      : exactList;

    const ranked = baseList.map((t) => ({
      ...t,
      rankScore: computeAIScore(t, rad, queryTerm).pct,
    }));

    if (sortMode === 'recommended') ranked.sort((a, b) => b.rankScore - a.rankScore);
    else if (sortMode === 'distance') ranked.sort((a, b) => a.distance - b.distance);
    else if (sortMode === 'callout') ranked.sort((a, b) => parseCalloutNumber(a.callout) - parseCalloutNumber(b.callout));
    else ranked.sort((a, b) => b.rating - a.rating);

    return ranked;
  }, [state.traders, rad, verifiedOnly, queryTerm, sortMode]);

  const selectedTrader = list.find((t) => t.id === selectedPin) || list[0];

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
                {list.length} verified local businesses within {rad} miles.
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
            <aside className="filter-card" aria-label="Search filters">
              <div className="filter-group">
                <label htmlFor="hubSelect" className="filter-title">
                  Location and postcode
                </label>
                <div style={{ marginBottom: 'var(--space-xs)' }}>
                  <CustomSelect
                    id="hubSelect"
                    ariaLabel="Location and postcode"
                    value={state.city}
                    onChange={setCity}
                    options={locationOptions.map((l) => ({
                      value: l.city,
                      label: l.city,
                      tag: l.tag,
                    }))}
                  />
                </div>
                <button
                  type="button"
                  className="lw-btn lw-btn-outline lw-btn-sm"
                  style={{ width: '100%' }}
                  onClick={handleDetectGps}
                >
                  <PinIcon size={16} />
                  <span>Detect my location</span>
                </button>
              </div>

              <div className="filter-group">
                <label htmlFor="radiusRange" className="filter-title">
                  Distance radius ({rad} miles)
                </label>
                <input
                  id="radiusRange"
                  type="range"
                  min={1}
                  max={50}
                  value={rad}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  style={{
                    width: '100%',
                    accentColor: 'var(--color-accent)',
                    marginBottom: 'var(--space-xs)',
                  }}
                />
                <div className="lw-radius-row">
                  {RADIUS_PRESETS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`lw-pill-ctrl ${rad === r ? 'is-active' : ''}`}
                      onClick={() => setRadius(r)}
                    >
                      {r}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <label htmlFor="serviceKeyword" className="filter-title">
                  Trade or service
                </label>
                <input
                  id="serviceKeyword"
                  type="search"
                  className="lw-input"
                  value={queryTerm}
                  onChange={(e) => setQueryTerm(e.target.value)}
                  placeholder="Boiler, electrician, locksmith"
                />
              </div>

              <div className="filter-group">
                <span className="filter-title">Accreditation filter</span>
                <label className="lw-check-filter">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                  />
                  <span>Verified Gas Safe, NICEIC, or FMB</span>
                </label>
              </div>

              <Link
                to={`${ROUTES.TRADER_PROFILE}?id=${list[0]?.id || 't1'}`}
                className="lw-btn lw-btn-outline"
                style={{ width: '100%' }}
              >
                Request Written Quote
              </Link>
            </aside>

            <section aria-label="Search results">
              {!list.length ? (
                <div className="lw-card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
                  <h3>No matching UK tradespeople within {rad} miles</h3>
                  <p style={{ color: 'var(--color-muted)', marginBottom: 'var(--space-md)' }}>
                    Increase the search radius or clear your service keyword filter.
                  </p>
                  <button
                    type="button"
                    className="lw-btn lw-btn-primary"
                    onClick={() => setRadius(50)}
                  >
                    Expand radius
                  </button>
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
                          <span className="lw-badge paid">{b.cert}</span>
                          {idx === 0 && sortMode === 'recommended' && (
                            <span className="lw-top-badge">Top rated</span>
                          )}
                        </div>

                        <div className="lw-listing-meta">
                          <span className="lw-rating-chip">
                            <span>{b.rating.toFixed(2)}</span>
                            <StarFilledIcon size={12} />
                          </span>
                          <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>
                            {b.reviews} reviews
                          </span>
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
                        <span>Written quotes</span>
                      </div>
                    </div>

                    <div className="lw-listing-actions">
                      <Link
                        to={`${ROUTES.TRADER_PROFILE}?id=${b.id}`}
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
                            <span className="lw-badge paid">{selectedTrader.cert}</span>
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
                            to={`${ROUTES.TRADER_PROFILE}?id=${selectedTrader.id}`}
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
