import { useCallback, useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getZoomForRadius(radiusMiles) {
  if (radiusMiles <= 2) return 14;
  if (radiusMiles <= 5) return 13;
  if (radiusMiles <= 12) return 12;
  if (radiusMiles <= 25) return 11;
  return 10;
}

function getTraderCoords(trader, centerLat, centerLng, radiusMiles) {
  if (Number.isFinite(trader.lat) && Number.isFinite(trader.lng)) {
    return [trader.lat, trader.lng];
  }
  const x = Number.isFinite(trader.x) ? trader.x : 50;
  const y = Number.isFinite(trader.y) ? trader.y : 50;
  const rMiles = Math.max(1, Number(radiusMiles) || 10);
  // 1 degree lat ~= 69 miles; distribute markers cleanly within ~72% of radius
  const maxLatDelta = (rMiles / 69) * 0.72;
  const cosLat = Math.max(0.4, Math.cos((centerLat * Math.PI) / 180));
  const maxLngDelta = maxLatDelta / cosLat;
  const latOffset = ((50 - y) / 36) * maxLatDelta;
  const lngOffset = ((x - 50) / 36) * maxLngDelta;
  return [centerLat + latOffset, centerLng + lngOffset];
}

export default function OpenStreetMapView({
  city,
  locations = [],
  radiusMiles = 10,
  traders = [],
  selectedId,
  onSelectTrader,
  // Optional (trader, index) => string; pins show the call-out fee by default
  pinLabel,
  showHud = true,
  // Negative values zoom out, e.g. for a small map that must show every pin
  zoomOffset = 0,
  // Off for maps embedded in a scrolling page, so the wheel scrolls the page
  scrollWheelZoom = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  const center = useMemo(() => {
    const query = String(city || '').trim().toLowerCase();
    const withCoords = locations.filter(
      (l) => Number.isFinite(l.lat) && Number.isFinite(l.lng)
    );
    const exact = withCoords.find((l) => l.city.toLowerCase() === query);
    const partial =
      exact ||
      (query
        ? withCoords.find((l) => l.city.toLowerCase().startsWith(query))
        : null);
    return partial
      ? { lat: partial.lat, lng: partial.lng }
      : { lat: 51.539, lng: -0.142 };
  }, [locations, city]);

  const handleRecentre = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([center.lat, center.lng], getZoomForRadius(radiusMiles) + zoomOffset, {
      animate: true,
    });
  }, [center.lat, center.lng, radiusMiles, zoomOffset]);

  // Initialize Leaflet map once with official OpenStreetMap tiles (no API key required)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: getZoomForRadius(radiusMiles) + zoomOffset,
      zoomControl: false,
      scrollWheelZoom,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        map.invalidateSize();
      });
      observer.observe(containerRef.current);
    }

    return () => {
      clearTimeout(timer);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update center & zoom when city or radius changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.setView([center.lat, center.lng], getZoomForRadius(radiusMiles) + zoomOffset, {
      animate: false,
    });
    map.invalidateSize();
  }, [center.lat, center.lng, radiusMiles, zoomOffset]);

  // Gently pan only when user clicks a trader outside the current map view
  const prevSelectedRef = useRef(selectedId);
  useEffect(() => {
    if (prevSelectedRef.current === selectedId) return;
    prevSelectedRef.current = selectedId;

    const map = mapRef.current;
    if (!map || !selectedId) return;
    const activeTrader = traders.find((t) => t.id === selectedId);
    if (!activeTrader) return;
    const [lat, lng] = getTraderCoords(
      activeTrader,
      center.lat,
      center.lng,
      radiusMiles
    );
    const bounds = map.getBounds().pad(-0.18);
    if (!bounds.contains([lat, lng])) {
      map.panTo([lat, lng], { animate: true });
    }
  }, [selectedId, traders, center.lat, center.lng, radiusMiles]);

  // Sync radius circle, center pin, and trader price markers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;

    group.clearLayers();

    L.circle([center.lat, center.lng], {
      radius: (Number(radiusMiles) || 10) * 1609.34,
      color: '#0060b8',
      weight: 1.5,
      dashArray: '5 5',
      fillColor: '#0060b8',
      fillOpacity: 0.06,
      interactive: false,
    }).addTo(group);

    L.circleMarker([center.lat, center.lng], {
      radius: 7,
      color: '#ffffff',
      weight: 3,
      fillColor: '#0a2540',
      fillOpacity: 1,
    })
      .bindTooltip(`Search hub · ${escapeHtml(city)}`, {
        className: 'osm-tooltip',
        direction: 'top',
        offset: [0, -10],
      })
      .addTo(group);

    traders.forEach((t, idx) => {
      const [lat, lng] = getTraderCoords(
        t,
        center.lat,
        center.lng,
        radiusMiles
      );
      const isSelected = selectedId === t.id;
      const isBest = idx === 0;
      const label = pinLabel ? pinLabel(t, idx) : t.callout;
      const classes = [
        'osm-price-pin',
        pinLabel ? 'is-numbered' : '',
        isBest && !pinLabel ? 'is-best' : '',
        isSelected ? 'is-selected' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const icon = L.divIcon({
        className: 'osm-pin-wrapper',
        html: `<button type="button" class="${classes}" aria-label="${escapeHtml(label)}. ${escapeHtml(t.name)}, call-out ${escapeHtml(t.callout)}">${escapeHtml(label)}</button>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([lat, lng], {
        icon,
        zIndexOffset: isSelected ? 900 : isBest ? 400 : 100,
      });

      marker.on('click', () => {
        onSelectTrader?.(t.id);
      });

      marker.bindTooltip(
        `<div class="osm-tip-title">${escapeHtml(t.name)}</div><div class="osm-tip-meta">${escapeHtml(t.area)} &middot; ${t.distance} mi &middot; ${t.rating.toFixed(2)} &#9733;</div>`,
        { className: 'osm-tooltip', direction: 'top', offset: [0, -34] }
      );

      marker.addTo(group);
    });
  }, [center.lat, center.lng, city, radiusMiles, traders, selectedId, onSelectTrader, pinLabel]);

  return (
    <div className="uk-map" aria-label="Interactive OpenStreetMap UK Trades Map">
      <div ref={containerRef} className="osm-map-canvas" />
      {showHud && (
      <div className="osm-map-hud">
        <div className="osm-map-overlay-pill">
          <span className="osm-live-dot" aria-hidden="true" />
          <span>
            {city} &middot; {radiusMiles} mi &middot; {traders.length} verified
          </span>
        </div>
        <button
          type="button"
          className="osm-recenter-btn"
          onClick={handleRecentre}
          title="Recentre map on search hub"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
          <span>Recentre</span>
        </button>
      </div>
      )}
    </div>
  );
}
