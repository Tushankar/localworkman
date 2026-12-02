import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { StarFilledIcon, VerifiedSealIcon, XIcon } from '../Icons';

const OpenStreetMapView = lazy(() => import('../OpenStreetMapView'));

const numberPin = (_t, idx) => String(idx + 1);

function Rating({ trader }) {
  if (!(trader.reviews > 0)) return <span className="lw-new-chip">New listing</span>;
  return (
    <>
      <span className="lw-rating-chip">
        <span>{trader.rating.toFixed(2)}</span>
        <StarFilledIcon size={11} />
        <span className="visually-hidden">out of 5</span>
      </span>
      <span className="lw-mapview-reviews">
        {trader.reviews} {trader.reviews === 1 ? 'review' : 'reviews'}
      </span>
    </>
  );
}

// Map view: a compact numbered list beside a large map. Picking a row or a pin
// selects that trader and shows its card over the map.
export default function SearchMapWorkspace({
  city,
  locationOptions,
  radiusMiles,
  list,
  selectedTrader,
  onSelectPin,
  onWiden,
  widenTo,
}) {
  return (
    <div className="lw-mapview">
      <section className="lw-mapview-list" aria-label="Tradespeople on the map">
        <div className="lw-results-bar">
          <span>
            <strong>
              {list.length} {list.length === 1 ? 'trader' : 'traders'}
            </strong>{' '}
            in this area
          </span>
          <span>Pick one to see it on the map</span>
        </div>

        <ol className="lw-mapview-rows">
          {list.map((b, i) => {
            const isSelected = selectedTrader?.id === b.id;
            return (
              <li key={b.id} className={isSelected ? 'is-selected' : ''}>
                <button
                  type="button"
                  className="lw-mapview-pick"
                  aria-pressed={isSelected}
                  onClick={() => onSelectPin(b.id)}
                >
                  <span className="lw-pin-num">{i + 1}</span>
                  <span className="lw-mapview-info">
                    <span className="lw-mapview-name">
                      {b.name}
                      {b.verified && <VerifiedSealIcon size={15} />}
                    </span>
                    <span className="lw-mapview-sub">
                      {[b.category, b.cert].filter(Boolean).join(', ')}
                    </span>
                    <span className="lw-mapview-meta">
                      <Rating trader={b} />
                      <span>
                        {b.distance} mi, {b.area}
                      </span>
                    </span>
                  </span>
                </button>
                {isSelected && (
                  <div className="lw-mapview-row-cta">
                    <span>Call-out {b.callout || 'on request'}</span>
                    <Link
                      to={`${ROUTES.REQUEST_QUOTE}?trader=${b.id}`}
                      className="lw-btn lw-btn-primary lw-btn-sm"
                    >
                      Request quote
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <div className="lw-mapview-foot">
          <Link to={ROUTES.REQUEST_QUOTE} className="lw-btn lw-btn-outline">
            Post one job, get several quotes
          </Link>
          {widenTo && (
            <button type="button" className="lw-link-btn" onClick={onWiden}>
              Widen search to {widenTo} miles
            </button>
          )}
        </div>
      </section>

      <div className="lw-mapview-map">
        <Suspense fallback={<div className="uk-map lw-map-loading">Loading map...</div>}>
          <OpenStreetMapView
            city={city}
            locations={locationOptions}
            radiusMiles={radiusMiles}
            traders={list}
            selectedId={selectedTrader?.id}
            onSelectTrader={onSelectPin}
            pinLabel={numberPin}
            zoomOffset={-1}
            scrollWheelZoom={false}
          />
        </Suspense>

        {selectedTrader && (
          <article className="lw-map-card" aria-label={`Selected: ${selectedTrader.name}`}>
            <div className="lw-map-card-head">
              <span className="lw-pin-num is-selected">
                {list.findIndex((b) => b.id === selectedTrader.id) + 1}
              </span>
              <div className="lw-map-card-title">
                <Link to={`${ROUTES.TRADER_PROFILE}?id=${selectedTrader.id}`}>
                  {selectedTrader.name}
                </Link>
                <span className="lw-mapview-meta">
                  <Rating trader={selectedTrader} />
                  <span>{selectedTrader.distance} mi</span>
                </span>
              </div>
              <button
                type="button"
                className="lw-icon-btn"
                aria-label="Close trader card"
                onClick={() => onSelectPin(null)}
              >
                <XIcon size={16} />
              </button>
            </div>
            <dl className="lw-map-card-facts">
              <div>
                <dt>Call-out</dt>
                <dd>{selectedTrader.callout || 'On request'}</dd>
              </div>
              <div>
                <dt>Replies in</dt>
                <dd>About {selectedTrader.avgReplyMins} min</dd>
              </div>
              <div>
                <dt>Covers</dt>
                <dd>{selectedTrader.radius ? `${selectedTrader.radius} mi` : 'Local'}</dd>
              </div>
            </dl>
            <div className="lw-map-card-actions">
              <Link
                to={`${ROUTES.REQUEST_QUOTE}?trader=${selectedTrader.id}`}
                className="lw-btn lw-btn-primary"
              >
                Request quote
              </Link>
              <Link
                to={`${ROUTES.TRADER_PROFILE}?id=${selectedTrader.id}`}
                className="lw-btn lw-btn-outline"
              >
                View profile
              </Link>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
