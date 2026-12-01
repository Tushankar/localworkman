import { Link } from 'react-router-dom';
import CustomSelect from '../CustomSelect';
import {
  ChevronDownIcon,
  PinIcon,
  SearchIcon,
  SlidersIcon,
  StarFilledIcon,
  XIcon,
} from '../Icons';
import {
  ACCOUNT_TYPE_OPTIONS,
  ACCREDITATIONS,
  FAST_REPLY_MINS,
  QUICK_TRADES,
  RADIUS_MAX,
  RADIUS_MIN,
  RADIUS_PRESETS,
  RATING_OPTIONS,
} from './searchUtils';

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
  accreditations,
  accreditationCounts,
  onToggleAccreditation,
  verifiedOnly,
  onVerifiedOnlyChange,
  fastReply,
  onFastReplyChange,
  firstTraderId,
  resultCount,
  resultNoun,
  t,
}) {
  const radiusFill = ((rad - RADIUS_MIN) / (RADIUS_MAX - RADIUS_MIN)) * 100;

  return (
    <>
      <button
        type="button"
        className="lw-filter-toggle"
        aria-expanded={filtersOpen}
        aria-controls="searchFilters"
        onClick={() => onToggleFilters((o) => !o)}
      >
        <SlidersIcon size={16} />
        <span>Filters</span>
        {activeFiltersCount > 0 && (
          <span className="lw-filter-count">{activeFiltersCount}</span>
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
            onChange={(e) => onRadiusChange(Number(e.target.value))}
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

        <div className="filter-group" role="group" aria-labelledby="accLabel">
          <span className="filter-title" id="accLabel">
            Accreditations
          </span>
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
                    onChange={() => onToggleAccreditation(a.id)}
                  />
                  <span className="lw-check-label">{a.label}</span>
                  <span className="lw-check-count">{count}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="filter-group" role="group" aria-labelledby="trustLabel">
          <span className="filter-title" id="trustLabel">
            Trust and response
          </span>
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
                onChange={(e) => onVerifiedOnlyChange(e.target.checked)}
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
                onChange={(e) => onFastReplyChange(e.target.checked)}
              />
            </label>
          </div>
        </div>

        <div className="filter-cta">
          <p>Free and no obligation. Compare written quotes in GBP.</p>
          <Link
            to={firstTraderId ? `/request-quote?trader=${firstTraderId}` : '/request-quote'}
            className="lw-btn lw-btn-primary"
            style={{ width: '100%' }}
          >
            Request written quote
          </Link>
          <button
            type="button"
            className="lw-btn lw-btn-outline lw-filter-done"
            onClick={() => onToggleFilters(false)}
          >
            Show {resultCount} {resultNoun}
          </button>
        </div>
      </aside>
    </>
  );
}
