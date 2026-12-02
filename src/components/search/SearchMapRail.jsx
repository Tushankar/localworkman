import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';

const OpenStreetMapView = lazy(() => import('../OpenStreetMapView'));

const RAIL_ROWS = 8;
const numberPin = (_t, idx) => String(idx + 1);

// Right-hand column beside the results list: a small map whose numbered pins
// match the numbers on the result photos, the same order as a table, and a
// way into the full map view.
export default function SearchMapRail({ city, locationOptions, radiusMiles, list, onOpenMap }) {
  const shown = list.slice(0, RAIL_ROWS);

  return (
    <aside className="lw-rail" aria-label="Results on the map">
      <div className="lw-rail-head">
        <h2>On the map</h2>
        <button type="button" className="lw-link-btn" onClick={() => onOpenMap()}>
          Open map view
        </button>
      </div>

      <div className="lw-rail-map">
        <Suspense fallback={<div className="uk-map lw-map-loading">Loading map...</div>}>
          <OpenStreetMapView
            city={city}
            locations={locationOptions}
            radiusMiles={radiusMiles}
            traders={list}
            onSelectTrader={onOpenMap}
            pinLabel={numberPin}
            showHud={false}
            zoomOffset={-2}
            scrollWheelZoom={false}
          />
        </Suspense>
      </div>

      {shown.length > 0 && (
        <table className="lw-rail-table">
          <caption className="visually-hidden">Results in list order with distance</caption>
          <tbody>
            {shown.map((b, i) => (
              <tr key={b.id}>
                <td className="lw-rail-num">{i + 1}</td>
                <td>
                  <Link to={`${ROUTES.TRADER_PROFILE}?id=${b.id}`}>{b.name}</Link>
                </td>
                <td className="lw-rail-dist">{b.distance} mi</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {list.length > RAIL_ROWS && (
        <p className="lw-rail-more">{list.length - RAIL_ROWS} more in the list</p>
      )}

      <div className="lw-rail-foot">
        <Link to={ROUTES.REQUEST_QUOTE} className="lw-btn lw-btn-outline">
          Post one job, get several quotes
        </Link>
      </div>
    </aside>
  );
}
