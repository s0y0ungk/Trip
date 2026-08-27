const PROVIDER_HOSTS = [
  { provider: "naver-map", hosts: ["map.naver.com", "naver.me"] },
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
 * Extension point for a real map-provider lookup (e.g. Google Places API)
 * once GOOGLE_MAPS_API_KEY is configured. Returns null when no key is set
 * so the caller falls back to Open Graph metadata — the app must keep
 * working with zero API keys configured.
 */
export async function enrichWithMapProvider(provider, parsedUrl) {
  const googleKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!googleKey || provider !== "google-maps" || !parsedUrl) {
    return null;
  }
  // Placeholder for a future Places API call. Left unimplemented on purpose
  // for this first version — falls through to Open Graph metadata.
  return null;
}
