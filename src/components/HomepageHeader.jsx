import { useEffect, useRef, useState } from 'react';
import { HERO_HEADLINES, SEARCH_PLACEHOLDERS } from '../constants/homepageData';
import { useClickOutside } from '../hooks/useClickOutside';
import { useMarketplace } from '../hooks/useMarketplace';
import { detectNearestUKHub } from '../utils/geolocation';
import PublicTopbar from './PublicTopbar';

export default function HomepageHeader({
  isScrolled,
  cityInputVal,
  onCityInputChange,
  searchTerm,
  onSearchTermChange,
  onSearchSubmit,
  onOpenVoiceSearch,
  onOpenDownloadApp,
  onOpenLogin,
  onOpenDirectoryModal,
}) {
  const { state, dict, setCity, setRadius, showToast } = useMarketplace();

  const [hlIdx, setHlIdx] = useState(0);
  const [hlFading, setHlFading] = useState(false);
  const [phIdx, setPhIdx] = useState(0);

  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [queryMenuOpen, setQueryMenuOpen] = useState(false);

  const cityRef = useRef(null);
  const queryRef = useRef(null);
  const searchInputRef = useRef(null);

  useClickOutside(cityRef, () => setCityMenuOpen(false), cityMenuOpen);
  useClickOutside(queryRef, () => setQueryMenuOpen(false), queryMenuOpen);

  useEffect(() => {
    const interval = setInterval(() => {
      if (state.lang !== 'EN') return;
      setHlFading(true);
      setTimeout(() => {
        setHlIdx((prev) => (prev + 1) % HERO_HEADLINES.length);
        setHlFading(false);
      }, 240);
    }, 4500);
    return () => clearInterval(interval);
  }, [state.lang]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (state.lang !== 'EN') return;
      if (document.activeElement !== searchInputRef.current && !searchTerm) {
        setPhIdx((prev) => (prev + 1) % SEARCH_PLACEHOLDERS.length);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [state.lang, searchTerm]);

  const filteredCities = state.ukLocations.filter((c) => {
    const q = cityInputVal.trim().toLowerCase();
    return (
      !q || c.city.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q)
    );
  });

  const filteredTopics = state.ukTopics
    .filter((t) => !searchTerm.trim() || t.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    .slice(0, 8);

  const handleDetectGps = () => {
    setCityMenuOpen(false);
    showToast('Checking UK GPS coordinates...');
    detectNearestUKHub(
      state.ukLocations,
      (matchedCity) => {
        onCityInputChange(matchedCity);
        setCity(matchedCity);
        showToast(`GPS matched UK postcode hub: ${matchedCity}`);
      },
      (fallbackCity, msg) => {
        onCityInputChange(fallbackCity);
        setCity(fallbackCity);
        showToast(msg);
      }
    );
  };

  const currentHeadline =
    state.lang === 'EN'
      ? HERO_HEADLINES[hlIdx]
      : { prefix: dict.h1Prefix, span: dict.h1Span };

  const activePlaceholder =
    state.lang === 'EN' ? SEARCH_PLACEHOLDERS[phIdx] : dict.searchPlaceholder;

  return (
    <header className={`lw-header ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="lw-container">
        <PublicTopbar onOpenLogin={onOpenLogin} />

        <div className="lw-search-header">
          <div className="lw-search-left">
            <p className={`lw-hero-headline ${hlFading ? 'is-fading' : ''}`}>
              {currentHeadline.prefix}
              <span>{currentHeadline.span}</span>
            </p>
            <form
              className="lw-search-form"
              onSubmit={(e) => {
                e.preventDefault();
                setQueryMenuOpen(false);
                onSearchSubmit(searchTerm.trim() || 'Gas Safe Plumbers');
              }}
            >
              <div className="lw-loc-wrap lw-dropdown-host" ref={cityRef}>
                <span className="lw-loc-pin" aria-hidden="true">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 3a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                </span>
                <input
                  id="city-auto-sug"
                  name="city"
                  className="lw-loc-input"
                  type="text"
                  value={cityInputVal}
                  autoComplete="off"
                  aria-label="UK Town, City or Postcode"
                  onFocus={() => setCityMenuOpen(true)}
                  onChange={(e) => {
                    onCityInputChange(e.target.value);
                    setCityMenuOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && filteredCities[0]) {
                      e.preventDefault();
                      onCityInputChange(filteredCities[0].city);
                      setCity(filteredCities[0].city);
                      setCityMenuOpen(false);
                    }
                  }}
                />
                <div
                  className={`lw-dropdown-menu ${cityMenuOpen ? 'is-open' : ''}`}
                  style={{ width: '295px' }}
                >
                  <button
                    type="button"
                    className="lw-dd-item"
                    style={{ color: '#0F3C78', fontWeight: 700 }}
                    onClick={handleDetectGps}
                  >
                    Detect My Location (GPS)
                    <span className="lw-dd-tag">HTML5 Geo</span>
                  </button>
                  {filteredCities.length ? (
                    filteredCities.map((c) => (
                      <button
                        key={c.city}
                        type="button"
                        className="lw-dd-item"
                        onClick={() => {
                          onCityInputChange(c.city);
                          setCity(c.city);
                          setCityMenuOpen(false);
                          showToast(`Location updated to ${c.city}`);
                        }}
                      >
                        {c.city}
                        <span className="lw-dd-tag">{c.tag}</span>
                      </button>
                    ))
                  ) : (
                    <div
                      style={{
                        padding: '10px 14px',
                        fontSize: '12px',
                        color: '#64748b',
                      }}
                    >
                      No matching UK town or postcode
                    </div>
                  )}
                </div>
              </div>

              <div className="lw-radius-wrap">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0F3C78"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="4" />
                </svg>
                <select
                  id="radius-filter"
                  name="radius"
                  className="lw-radius-select"
                  aria-label="Search Distance Radius"
                  value={state.radius}
                  onChange={(e) => {
                    const r = Number(e.target.value) || 10;
                    setRadius(r);
                    showToast(`Geospatial search radius set to ${r} miles`);
                  }}
                >
                  <option value={1}>Within 1 mile</option>
                  <option value={3}>Within 3 miles</option>
                  <option value={5}>Within 5 miles</option>
                  <option value={10}>Within 10 miles</option>
                  <option value={25}>Within 25 miles</option>
                  <option value={50}>Within 50 miles</option>
                </select>
              </div>

              <div className="lw-query-wrap lw-dropdown-host" ref={queryRef}>
                <input
                  id="main-auto"
                  name="query"
                  ref={searchInputRef}
                  className="lw-query-input"
                  type="search"
                  value={searchTerm}
                  placeholder={activePlaceholder}
                  autoComplete="off"
                  aria-label="Search UK Trades and Businesses"
                  onFocus={() => setQueryMenuOpen(true)}
                  onChange={(e) => {
                    onSearchTermChange(e.target.value);
                    setQueryMenuOpen(true);
                  }}
                />
                <button
                  type="button"
                  className="lw-voice-btn"
                  aria-label="Voice Search"
                  onClick={onOpenVoiceSearch}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <rect x="9" y="2.5" width="6" height="11.5" rx="3" fill="#0F3C78" />
                    <path d="M9 9.5h6v1.5a3 3 0 0 1-6 0V9.5z" fill="#C8102E" />
                    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
                    <path d="M12 18v3.5M9 21.5h6" stroke="#0B6E4F" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
                <button type="submit" className="lw-search-btn" aria-label="Search">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-4-4" />
                  </svg>
                </button>

                <div
                  className={`lw-dropdown-menu ${queryMenuOpen ? 'is-open' : ''}`}
                  style={{ width: '100%' }}
                >
                  {filteredTopics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      className="lw-dd-item"
                      onClick={() => {
                        onSearchTermChange(topic);
                        setQueryMenuOpen(false);
                        onSearchSubmit(topic);
                      }}
                    >
                      <span>{topic}</span>
                      <span className="lw-dd-tag">
                        within {state.radius} mi of {cityInputVal || 'London'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>

          <a
            href="#download-app"
            className="lw-download-cta"
            onClick={(e) => {
              e.preventDefault();
              onOpenDownloadApp();
            }}
          >
            <span>Download App</span>
            <span className="lw-phone-badge">
              <span style={{ color: '#0F3C78' }}>L</span>
              <span style={{ color: '#C8102E' }}>W</span>
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}
