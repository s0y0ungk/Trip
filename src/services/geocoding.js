// Calls TRIP's own /api/geocode proxy (see src/server/geocodeProxy.js),
// which forwards to Nominatim (OpenStreetMap's geocoder) server-side — free,
// keyless, and resolves both city-level destinations and POI-level place
// names, so this stays a generic "any place/destination" resolver rather
// than a hardcoded location table.
const cache = new Map();

/** Resolves a free-text place/destination name to { latitude, longitude,
 * displayName }, or null if nothing matched or the request failed. Results
 * are cached in memory for the session. */
export async function resolveLocation(query) {
  const trimmed = (query || "").trim();
  if (!trimmed) return null;

  if (cache.has(trimmed)) return cache.get(trimmed);

  let result = null;
  try {
    const response = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
    if (response.ok) {
      const data = await response.json();
      if (typeof data.latitude === "number" && typeof data.longitude === "number") {
        result = data;
      }
    }
  } catch {
    result = null;
  }

  cache.set(trimmed, result);
  return result;
}
