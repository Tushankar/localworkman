import { useEffect } from 'react';
import CustomSelect from '../CustomSelect';
import { PinIcon, SearchIcon, SlidersIcon, StarFilledIcon, XIcon } from '../Icons';
import {
  ACCOUNT_TYPE_OPTIONS,
  FAST_REPLY_MINS,
  MIN_CERT_OPTIONS,
  QUICK_TRADES,
  RADIUS_PRESETS,
  RATING_OPTIONS,
  REGISTRATIONS,
} from './searchUtils';

const SHEET_QUERY = '(max-width: 1024px)';

// Filters column on desktop; a full-screen sheet on tablets and phones,
// opened from the Filters button in the results toolbar.
export default function SearchFiltersSidebar({
  filtersOpen,
  onToggleFilters,
  activeFiltersCount,
  canReset,
  onResetFilters,
  city,
  onCityChange,
  locationOptions,
  onDetectGps,
  rad,
  onRadiusChange,
  queryTerm,
  onQueryTermChange,
  accountType,
  onAccountTypeChange,
  minRating,
  onMinRatingChange,
  minCert,
  minCertCounts,
  onMinCertChange,
  registrations,
  registrationCounts,
  onToggleRegistration,
  fastReply,
  onFastReplyChange,
  resultCount,
  resultNoun,
  t,
}) {
  // While the sheet is open on a small screen: lock page scroll, close on Escape
  useEffect(() => {
    if (!filtersOpen || !window.matchMedia(SHEET_QUERY).matches) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onToggleFilters(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [filtersOpen, onToggleFilters]);

  return (
    <>
      {filtersOpen && (
        <button
          type="button"
          className="lw-sheet-backdrop"
          aria-label="Close filters"
          tabIndex={-1}
          onClick={() => onToggleFilters(false)}
        />
      )}

      <aside
        id="searchFilters"
        className={`filter-card ${filtersOpen ? 'is-open' : ''}`}
        aria-label="Search filters"
      >
        <div className="filter-head">
          <button
            type="button"
            className="lw-icon-btn lw-sheet-only"
            aria-label="Close filters"
            onClick={() => onToggleFilters(false)}
          >
            <XIcon size={18} />
          </button>
          <h2 className="filter-head-title">
            <SlidersIcon size={16} />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="lw-filter-count">{activeFiltersCount}</span>
            )}
          </h2>
          <button
            type="button"
            className="filter-reset"
            onClick={onResetFilters}
            disabled={!canReset}
          >
            Reset all
          </button>
        </div>

        <div className="filter-body">
          <div className="filter-group">
            <label htmlFor="hubSelect" className="filter-title">
              Location
            </label>
            <CustomSelect
              id="hubSelect"
              ariaLabel="Location"
              value={city}
              onChange={onCityChange}
              options={locationOptions.map((l) => ({
                value: l.city,
                label: l.city,
                tag: l.tag,
              }))}
            />
            <button type="button" className="filter-link-btn" onClick={onDetectGps}>
              <PinIcon size={14} />
              <span>Use my current location</span>
            </button>
          </div>

          <div className="filter-group">
            <div className="filter-title-row">
              <span className="filter-title" id="radiusLabel">
                Distance
              </span>
              <span className="filter-value">Within {rad} mi</span>
            </div>
            <div className="lw-radius-row" role="group" aria-labelledby="radiusLabel">
              {RADIUS_PRESETS.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`lw-radius-chip ${rad === r ? 'is-active' : ''}`}
                  aria-pressed={rad === r}
                  onClick={() => onRadiusChange(r)}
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
                onChange={(e) => onQueryTermChange(e.target.value)}
                placeholder="e.g. boiler repair"
                autoComplete="off"
              />
              {queryTerm && (
                <button
                  type="button"
                  className="lw-input-clear"
                  aria-label="Clear trade or service"
                  onClick={() => onQueryTermChange('')}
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
                    onClick={() => onQueryTermChange(active ? '' : trade)}
                  >
                    {trade}
                  </button>
                );
              })}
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
                  onClick={() => onMinRatingChange(opt.value)}
                >
                  {opt.value > 0 && <StarFilledIcon size={12} />}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group" role="radiogroup" aria-labelledby="minCertLabel">
            <span className="filter-title" id="minCertLabel">
              Minimum certification
            </span>
            <div className="lw-filter-options">
              {MIN_CERT_OPTIONS.map((o) => {
                const count = minCertCounts[o.value] || 0;
                return (
                  <label
                    key={o.value}
                    className={`lw-check-filter ${count === 0 ? 'is-empty' : ''}`}
                  >
                    <input
                      type="radio"
                      name="minCert"
                      value={o.value}
                      checked={minCert === o.value}
                      onChange={() => onMinCertChange(o.value)}
                    />
                    <span className="lw-check-label">{o.label}</span>
                    <span className="lw-check-count">{count}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="filter-group" role="group" aria-labelledby="regLabel">
            <span className="filter-title" id="regLabel">
              Trade registrations
            </span>
            <div className="lw-filter-options">
              {REGISTRATIONS.map((r) => {
                const count = registrationCounts[r.id] || 0;
                return (
                  <label
                    key={r.id}
                    className={`lw-check-filter ${count === 0 ? 'is-empty' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={registrations.includes(r.id)}
                      onChange={() => onToggleRegistration(r.id)}
                    />
                    <span className="lw-check-label">{r.label}</span>
                    <span className="lw-check-count">{count}</span>
                  </label>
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
                  onClick={() => onAccountTypeChange(opt.value)}
                >
                  <span>
                    {t(
                      opt.value === 'all'
                        ? 'customer.filter.all'
                        : opt.value === 'company'
                          ? 'customer.filter.companies'
                          : 'customer.filter.soleTraders'
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group" role="group" aria-labelledby="trustLabel">
            <span className="filter-title" id="trustLabel">
              Response
            </span>
            <div className="lw-filter-options">
              <label className="lw-switch-filter">
                <span className="lw-check-label">
                  <span>Fast responders</span>
                  <small>Usually reply within {FAST_REPLY_MINS} mins</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={fastReply}
                  onChange={(e) => onFastReplyChange(e.target.checked)}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="filter-cta lw-sheet-only">
          <button
            type="button"
            className="lw-btn lw-btn-outline"
            onClick={onResetFilters}
            disabled={!canReset}
          >
            Clear all
          </button>
          <button
            type="button"
            className="lw-btn lw-btn-primary"
            onClick={() => onToggleFilters(false)}
          >
            Show {resultCount} {resultNoun}
          </button>
        </div>
      </aside>
    </>
  );
}
