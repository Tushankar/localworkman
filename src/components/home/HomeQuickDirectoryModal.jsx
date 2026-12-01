import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { computeAIScore } from '../../services/aiMatchService';
import Modal from '../Modal';

export default function HomeQuickDirectoryModal({
  isOpen,
  onClose,
  dirTerm,
  cityInput,
  traders,
  radius,
  onRadiusChange,
}) {
  const navigate = useNavigate();
  const [dirView, setDirView] = useState('list');
  const [dirSort, setDirSort] = useState('ai');
  const [dirPin, setDirPin] = useState('t1');

  const scoredDirectoryTraders = useMemo(
    () =>
      traders
        .filter((t) => t.distance <= (radius || 10))
        .map((t) => ({ ...t, ai: computeAIScore(t, radius || 10, dirTerm) }))
        .sort((a, b) => {
          if (dirSort === 'ai') return b.ai.pct - a.ai.pct;
          if (dirSort === 'distance') return a.distance - b.distance;
          return b.rating - a.rating;
        }),
    [traders, radius, dirTerm, dirSort]
  );

  const activePinTrader =
    scoredDirectoryTraders.find((t) => t.id === dirPin) ||
    scoredDirectoryTraders[0];
  const radiusScalePct = Math.min(86, 26 + ((radius || 10) / 50) * 60);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${dirTerm} near ${cityInput || 'London, NW1'}`}
      subtitle={`UK Trades within ${radius} mile${radius > 1 ? 's' : ''} • List & Postcode Map`}
      size="xl"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
          paddingBottom: '12px',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className={`lw-ws-tab ${dirView === 'list' ? 'is-active' : ''}`}
            onClick={() => setDirView('list')}
          >
            List View ({scoredDirectoryTraders.length})
          </button>
          <button
            type="button"
            className={`lw-ws-tab ${dirView === 'map' ? 'is-active' : ''}`}
            onClick={() => setDirView('map')}
          >
            Interactive Map View
          </button>
          <select
            value={radius}
            onChange={(e) => onRadiusChange(Number(e.target.value))}
            style={{
              height: '34px',
              border: '1px solid #cbd5e1',
              borderRadius: '7px',
              padding: '0 10px',
              fontSize: '12.5px',
              color: '#0F3C78',
              fontWeight: 600,
              background: '#ffffff',
            }}
          >
            {[1, 3, 5, 10, 25, 50].map((r) => (
              <option key={r} value={r}>
                Radius: {r} mile{r > 1 ? 's' : ''}
              </option>
            ))}
          </select>
          <select
            value={dirSort}
            onChange={(e) => setDirSort(e.target.value)}
            style={{
              height: '34px',
              border: '1px solid #cbd5e1',
              borderRadius: '7px',
              padding: '0 10px',
              fontSize: '12.5px',
              background: '#ffffff',
            }}
          >
            <option value="ai">Sort: Best Match</option>
            <option value="distance">Sort: Nearest Distance</option>
            <option value="rating">Sort: Highest Rating</option>
          </select>
        </div>
        <span style={{ fontSize: '12px', color: '#0B6E4F', fontWeight: 600 }}>
          &#10003; Free Customer Search • GBP (£)
        </span>
      </div>

      {!scoredDirectoryTraders.length ? (
        <div style={{ padding: '26px', textAlign: 'center', color: '#475569' }}>
          No vetted traders within {radius} mile(s). Expand the radius filter to 10–50 miles to include regional UK specialists.
        </div>
      ) : dirView === 'list' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px' }}>
          {scoredDirectoryTraders.map((b, idx) => (
            <div
              key={b.id}
              style={{
                border: idx === 0 && dirSort === 'ai' ? '2px solid #533afd' : '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '14px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '14px',
                flexWrap: 'wrap',
                background: idx === 0 && dirSort === 'ai' ? '#faf9ff' : '#ffffff',
              }}
            >
              <div style={{ flex: 1, minWidth: '250px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  {idx === 0 && dirSort === 'ai' ? (
                    <span className="lw-badge sch" style={{ background: '#0F3C78', color: '#ffffff' }}>
                      TOP MATCH &bull; {b.ai.pct}%
                    </span>
                  ) : (
                    <span className="lw-badge sch">{b.ai.pct}% Match</span>
                  )}
                  <strong style={{ fontSize: '15.5px', color: '#111827' }}>{b.name}</strong>
                  <span className="lw-badge paid">{b.cert}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap', fontSize: '12.5px' }}>
                  <span style={{ background: '#0e6245', color: '#ffffff', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                    {b.rating.toFixed(2)} &#9733;
                  </span>
                  <span style={{ color: '#4B5563' }}>({b.reviews} verified reviews)</span>
                  <span style={{ color: '#0F3C78', fontWeight: 600 }}>| {b.distance} miles away</span>
                  <span style={{ color: '#b45309', fontWeight: 600 }}>| Avg Reply: {b.avgReplyMins} mins</span>
                  <span style={{ color: '#0B6E4F', fontWeight: 700 }}>| Call-out: {b.callout}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                  <span className="lw-badge new">Rating (30%): {b.ai.rb}%</span>
                  <span className="lw-badge new">Relevance (25%): {b.ai.snlp}%</span>
                  <span className="lw-badge new">Speed (20%): {b.ai.cspeed}%</span>
                  <span className="lw-badge new">Reliability (15%): {b.ai.jrel}%</span>
                  <span className="lw-badge new">Proximity (10%): {b.ai.pgeo}%</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', minWidth: '165px' }}>
                <button
                  type="button"
                  className="lw-btn-crimson"
                  onClick={() => {
                    onClose();
                    navigate(`${ROUTES.REQUEST_QUOTE}?trader=${b.id}`);
                  }}
                >
                  Request Live Quote
                </button>
                <button
                  type="button"
                  className="lw-btn-navy"
                  onClick={() => {
                    onClose();
                    navigate(`${ROUTES.TRADER_PROFILE}?id=${b.id}`);
                  }}
                >
                  View Full Profile
                </button>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                  Contact details unlock once a booking is locked.
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="map-split" style={{ marginTop: '14px' }}>
          <div className="uk-map" style={{ minHeight: '380px' }} aria-label="UK Geospatial Postcode Map">
            <svg
              viewBox="0 0 600 360"
              width="100%"
              height="100%"
              style={{ display: 'block', position: 'absolute', inset: 0 }}
              aria-hidden="true"
            >
              <defs>
                <pattern id="ukGridModal" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#d5e3f0" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="600" height="360" fill="#e8f1f8" />
              <rect width="600" height="360" fill="url(#ukGridModal)" />
              <path d="M0 245 Q 160 205, 310 232 T 600 212" fill="none" stroke="#93c5fd" strokeWidth="18" strokeLinecap="round" />
              <circle cx="300" cy="180" r={radiusScalePct * 1.9} fill="rgba(15,60,120,0.09)" stroke="#0F3C78" strokeWidth="2" strokeDasharray="6 5" />
              <circle cx="300" cy="180" r="8" fill="#0F3C78" stroke="#ffffff" strokeWidth="3" />
              <text x="312" y="184" fontSize="12" fontWeight="700" fill="#0F3C78">
                You ({cityInput || 'London, NW1'})
              </text>
            </svg>
            {scoredDirectoryTraders.map((t, i) => (
              <button
                key={t.id}
                type="button"
                className={`map-pin ${i === 0 ? 'is-best' : ''} ${
                  activePinTrader?.id === t.id ? 'is-selected' : ''
                }`}
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
                onClick={() => setDirPin(t.id)}
              >
                {i === 0 ? '#1 ' : ''}
                {t.callout}
              </button>
            ))}
          </div>
          {activePinTrader && (
            <div className="lw-card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <span className="lw-badge sch" style={{ marginBottom: '8px' }}>{activePinTrader.ai.pct}% Match</span>
                <h3 style={{ margin: '0 0 4px', fontSize: '17px' }}>{activePinTrader.name}</h3>
                <div style={{ fontSize: '12.5px', color: '#475569', marginBottom: '10px' }}>
                  {activePinTrader.area} &bull; {activePinTrader.distance} miles away
                </div>
                <p style={{ margin: 0, fontSize: '12.5px', color: '#334155', lineHeight: 1.5 }}>
                  Verified badge: <strong>{activePinTrader.cert}</strong>. Fixed-price quote proposals supported with Klarna Pay in 30 Days or 3 interest-free monthly splits.
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  className="lw-btn-crimson"
                  onClick={() => {
                    onClose();
                    navigate(`${ROUTES.REQUEST_QUOTE}?trader=${activePinTrader.id}`);
                  }}
                >
                  Request Live Quote
                </button>
                <button
                  type="button"
                  className="lw-btn-outline-sm"
                  onClick={() => {
                    onClose();
                    navigate(`${ROUTES.TRADER_PROFILE}?id=${activePinTrader.id}`);
                  }}
                >
                  Inspect Accreditations
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
