import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import AccountTypeBadge from '../../portals/customer/AccountTypeBadge';
import {
  PinIcon,
  ShieldIcon,
  StarFilledIcon,
  VerifiedSealIcon,
} from '../Icons';
import { getTraderThumb } from './searchUtils';

const OpenStreetMapView = lazy(() => import('../OpenStreetMapView'));

export default function SearchMapWorkspace({
  city,
  locationOptions,
  radiusMiles,
  list,
  selectedTrader,
  onSelectPin,
}) {
  return (
    <div className="lw-map-workspace">
      <div className="map-split">
        <Suspense
          fallback={
            <div
              className="uk-map"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-muted)',
                fontSize: 'var(--text-sm)',
              }}
            >
              Loading map...
            </div>
          }
        >
          <OpenStreetMapView
            city={city}
            locations={locationOptions}
            radiusMiles={radiusMiles}
            traders={list}
            selectedId={selectedTrader?.id}
            onSelectTrader={onSelectPin}
          />
        </Suspense>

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
                loading="lazy"
                decoding="async"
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
                  <span className="lw-stat-val">
                    {selectedTrader.avgReplyMins} mins
                  </span>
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
                onClick={() => onSelectPin(b.id)}
              >
                <img
                  src={getTraderThumb(b)}
                  alt=""
                  width={52}
                  height={52}
                  loading="lazy"
                  decoding="async"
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
                    <span className="lw-mini-reviews">{b.reviews} reviews</span>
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
  );
}
