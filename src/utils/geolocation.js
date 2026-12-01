export const detectNearestUKHub = (ukLocations, onResult, onFallback) => {
  if (!navigator.geolocation) {
    onFallback('London, NW1', 'Location set to Central London, NW1');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      let best = ukLocations[0] || { city: 'London, NW1' };
      let bestDist = Infinity;
      ukLocations.forEach((loc) => {
        const d = Math.hypot(
          (loc.lat || 51.5) - pos.coords.latitude,
          (loc.lng || -0.1) - pos.coords.longitude
        );
        if (d < bestDist) {
          bestDist = d;
          best = loc;
        }
      });
      onResult(best.city);
    },
    () => {
      onFallback('London, NW1', 'Calibrated nearest hub: London, NW1');
    },
    { timeout: 2200 }
  );
};
