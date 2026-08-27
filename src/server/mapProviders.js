import { importFromNaverMap } from "./naverPlace.js";

const PROVIDER_HOSTS = [
  {
    provider: "naver-map",
    hosts: ["map.naver.com", "naver.me", "m.place.naver.com", "pcmap.place.naver.com", "place.naver.com"],
  },
  { provider: "kakao-map", hosts: ["map.kakao.com", "place.map.kakao.com"] },
  { provider: "google-maps", hosts: ["maps.google.com", "goo.gl", "maps.app.goo.gl"] },
];

/** Identifies which map service a URL belongs to, if any (used to decide
 * whether a future dedicated API integration applies to this link). */
export function detectMapProvider(parsedUrl) {
  const host = parsedUrl.hostname.toLowerCase();
  const match = PROVIDER_HOSTS.find(({ hosts }) => hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  return match ? match.provider : null;
}

/**
 * Extension point for a dedicated map-provider lookup. Naver map/place
 * links are handled directly (no API key needed — see naverPlace.js);
 * Google Maps links fall back to Open Graph metadata until
 * GOOGLE_MAPS_API_KEY is configured. Returns null so the caller falls back
 * to generic Open Graph scraping — the app must keep working when a
 * provider-specific lookup can't produce a result.
 */
export async function enrichWithMapProvider(provider, parsedUrl) {
  if (!parsedUrl) return null;

  if (provider === "naver-map") {
    return importFromNaverMap(parsedUrl);
  }

  const googleKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!googleKey || provider !== "google-maps") {
    return null;
  }
  // Placeholder for a future Places API call. Left unimplemented on purpose
  // for this first version — falls through to Open Graph metadata.
  return null;
}
