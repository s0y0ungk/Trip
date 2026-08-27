// Nominatim (OpenStreetMap's geocoder) requires a descriptive User-Agent
// identifying the calling application, which browsers refuse to let JS set
// on a fetch() request — so this runs server-side (via the Vite dev/preview
// middleware, same pattern as the places-import proxy) instead of being
// called directly from the client. Free, keyless, no external server added.
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "TRIP-Travel-Planner/1.0 (personal project, non-commercial)";
const FETCH_TIMEOUT_MS = 8000;
const MAX_QUERY_LENGTH = 200;

export class GeocodeError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** Resolves a free-text place/destination name to { latitude, longitude,
 * displayName }, or null if Nominatim found nothing. */
export async function geocode(query) {
  const trimmed = (query || "").trim().slice(0, MAX_QUERY_LENGTH);
  if (!trimmed) {
    throw new GeocodeError("INVALID_QUERY", "검색어를 입력해주세요.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response;
  try {
    const url = `${NOMINATIM_URL}?q=${encodeURIComponent(trimmed)}&format=json&limit=1&accept-language=ko`;
    response = await fetch(url, { signal: controller.signal, headers: { "User-Agent": USER_AGENT } });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new GeocodeError("TIMEOUT", "위치 정보를 불러오지 못했어요.");
    }
    throw new GeocodeError("FETCH_FAILED", "위치 정보를 불러오지 못했어요.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new GeocodeError("FETCH_FAILED", "위치 정보를 불러오지 못했어요.");
  }

  const results = await response.json();
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }

  const best = results[0];
  return {
    latitude: Number(best.lat),
    longitude: Number(best.lon),
    displayName: best.display_name,
  };
}
