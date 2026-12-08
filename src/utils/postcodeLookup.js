// The user's own postcode from their device location: browser geolocation, then a reverse lookup
// on postcodes.io (free, no key, ONS data). Only the coordinates leave the browser, and only after
// the browser's own permission prompt is accepted.

const LOOKUP = 'https://api.postcodes.io/postcodes';

const position = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('unavailable'));
    navigator.geolocation.getCurrentPosition(resolve, (err) => reject(new Error(err.code === 1 ? 'denied' : 'unavailable')), {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 5 * 60 * 1000,
    });
  });

/**
 * Resolves { postcode, area } for where the device is, e.g. { postcode: 'NW1 7HU', area: 'Camden' }.
 * Rejects with Error('denied' | 'unavailable' | 'outside_uk').
 */
export async function detectPostcode() {
  const { coords } = await position();
  const url = `${LOOKUP}?lon=${coords.longitude.toFixed(5)}&lat=${coords.latitude.toFixed(5)}&radius=2000&limit=1`;
  let data;
  try {
    const res = await fetch(url);
    data = await res.json();
  } catch {
    throw new Error('unavailable');
  }
  const hit = data?.result?.[0];
  if (!hit) throw new Error('outside_uk');
  return { postcode: hit.postcode, area: hit.admin_ward && hit.admin_district ? `${hit.admin_ward}, ${hit.admin_district}` : hit.admin_district || hit.region || '' };
}
