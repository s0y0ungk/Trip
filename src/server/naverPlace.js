import { fetchHtml, resolveFinalUrl, HttpFetchError } from "./httpFetch.js";
import { guessCategory } from "./categorize.js";

const NAVER_PLACE_MAX_BODY_BYTES = 6_000_000; // place pages embed a large JSON state blob near the end of <body>

const PLACE_ID_PATH_RE =
  /\/(?:place|restaurant|cafe|hairshop|hospital|pharmacy|attraction|accommodation|hotel|club|theater|beauty)\/(\d+)/i;
const NUMERIC_SEGMENT_RE = /^\d{5,}$/;

function defaultLog(reason, details) {
  console.error(`[places-import:naver] ${reason}`, details);
}

/** Pulls a Naver place id out of any known Naver map/place URL shape. */
export function extractNaverPlaceId(url) {
  if (!url) return null;

  const pathMatch = url.pathname.match(PLACE_ID_PATH_RE);
  if (pathMatch) return pathMatch[1];

  const segments = url.pathname.split("/").filter(Boolean).reverse();
  const numericSegment = segments.find((segment) => NUMERIC_SEGMENT_RE.test(segment));
  if (numericSegment) return numericSegment;

  const idParam = url.searchParams.get("id") || url.searchParams.get("pinId");
  if (idParam && NUMERIC_SEGMENT_RE.test(idParam)) return idParam;

  return null;
}

/** Best-effort place-name fallback from the URL itself (query text or a
 * /search/{name}/place/... segment), used when Naver's page data can't be
 * read at all — keeps requirement "이미지/좌표 없어도 이름만이라도 등록". */
export function extractNameFromUrl(url) {
  if (!url) return "";

  const queryName = url.searchParams.get("query") || url.searchParams.get("placeName") || url.searchParams.get("name");
  if (queryName && queryName.trim()) {
    try {
      return decodeURIComponent(queryName).trim();
    } catch {
      return queryName.trim();
    }
  }

  const segments = url.pathname.split("/").filter(Boolean);
  const searchIdx = segments.indexOf("search");
  if (searchIdx !== -1 && segments[searchIdx + 1]) {
    try {
      const decoded = decodeURIComponent(segments[searchIdx + 1]).replace(/\+/g, " ").trim();
      if (decoded && !NUMERIC_SEGMENT_RE.test(decoded)) return decoded;
    } catch {
      // ignore malformed segment
    }
  }

  return "";
}

/** Extracts a balanced `{...}` object literal starting after `marker` in
 * `html`, tolerant of braces inside quoted strings — regex alone can't
 * safely find the end of a large embedded JSON blob. */
function extractBalancedJson(html, marker) {
  const markerIdx = html.indexOf(marker);
  if (markerIdx === -1) return null;

  const start = html.indexOf("{", markerIdx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return html.slice(start, i + 1);
    }
  }
  return null;
}

/** Parses the Apollo Client cache Naver's place pages embed as
 * `window.__APOLLO_STATE__` — this is where the actual place name,
 * category, address and coordinates live; the server-rendered HTML itself
 * has no usable <title>/OG tags for place pages. */
export function parseApolloState(html) {
  const json = extractBalancedJson(html, "window.__APOLLO_STATE__");
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function findPlaceDetailBase(state, placeId) {
  const direct = state[`PlaceDetailBase:${placeId}`];
  if (direct) return direct;

  const entry = Object.values(state).find((value) => value && value.__typename === "PlaceDetailBase");
  return entry || null;
}

// blogfiles.pstatic.net (raw user-uploaded blog photos) 403s any request
// carrying a third-party Referer — it only tolerates naver.com pages or no
// referer at all, so it renders fine inside Naver's own app but always
// breaks as an <img src> on our page. Naver's other CDN hosts (phinf
// variants, the search.pstatic.net resize proxy) don't do this. Rather than
// show a broken image, treat a hotlink-blocked URL as "no image" — the
// client already renders a placeholder for that, which beats a broken icon.
const HOTLINK_BLOCKED_HOSTS = ["blogfiles.pstatic.net"];

function isHotlinkSafe(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return !HOTLINK_BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
  } catch {
    return false;
  }
}

// PlaceDetailImages has no id of its own, so Apollo keeps it nested inside
// its parent (PlaceDetailBase.images) rather than hoisting it to a
// top-level "PlaceDetailImages:<id>" cache entry — a flat scan of
// Object.values(state) misses it, so this walks the whole tree instead.
function findOfficialImage(state) {
  const visited = new Set();

  function search(node) {
    if (!node || typeof node !== "object" || visited.has(node)) return null;
    visited.add(node);

    if (!Array.isArray(node) && node.__typename === "PlaceDetailImages" && Array.isArray(node.images)) {
      const first = node.images.find((image) => image && image.origin && isHotlinkSafe(image.origin));
      if (first) return first.origin;
    }

    const children = Array.isArray(node) ? node : Object.values(node);
    for (const child of children) {
      if (child && typeof child === "object") {
        const found = search(child);
        if (found) return found;
      }
    }
    return null;
  }

  return search(state);
}

// Some categories (popup stores, events, places with sparse business
// photos) have no PlaceDetailImages block at all — fall back to the first
// hotlink-safe photo in the top-photo carousel (these ARE top-level cache
// entries, keyed "PlaceDetailTopPhotoItem:<id>", so a flat scan is enough).
function findTopPhotoImage(state) {
  const item = Object.values(state).find(
    (value) =>
      value &&
      value.__typename === "PlaceDetailTopPhotoItem" &&
      value.mediaFormat === "image" &&
      value.thumbnailUrl &&
      isHotlinkSafe(value.thumbnailUrl)
  );
  return item ? item.thumbnailUrl : null;
}

function findRepresentativeImage(state) {
  return findOfficialImage(state) || findTopPhotoImage(state) || "";
}

function buildResult({ name, image = "", address = "", category = "", description = "", url, latitude = null, longitude = null }) {
  return {
    name,
    image,
    address,
    category: category || guessCategory(name),
    description,
    url,
    latitude,
    longitude,
  };
}

/**
 * Imports a place from any Naver map/place URL (naver.me short link,
 * map.naver.com SPA entry link, or a m.place.naver.com/pcmap.place.naver.com
 * detail link). Returns null (never throws for soft failures) when nothing
 * usable could be found, so the caller can fall back to generic Open Graph
 * scraping instead of hard-failing the whole import.
 */
export async function importFromNaverMap(parsedUrl, { log = defaultLog } = {}) {
  let resolvedUrl = parsedUrl;
  let placeId = extractNaverPlaceId(parsedUrl);

  if (!placeId) {
    try {
      resolvedUrl = await resolveFinalUrl(parsedUrl);
      placeId = extractNaverPlaceId(resolvedUrl);
    } catch (err) {
      log("REDIRECT_FAILED", { url: parsedUrl.toString(), reason: err instanceof HttpFetchError ? err.code : err.message });
      resolvedUrl = parsedUrl;
    }
  }

  const fallbackName = extractNameFromUrl(resolvedUrl) || extractNameFromUrl(parsedUrl);
  const originUrl = resolvedUrl.toString();

  if (!placeId) {
    log("PLACE_ID_NOT_FOUND", { url: originUrl });
    if (!fallbackName) return null;
    return buildResult({ name: fallbackName, url: originUrl });
  }

  let html;
  try {
    ({ html } = await fetchHtml(`https://m.place.naver.com/place/${placeId}/home`, {
      maxBodyBytes: NAVER_PLACE_MAX_BODY_BYTES,
    }));
  } catch (err) {
    log("HTML_FETCH_FAILED", { placeId, reason: err instanceof HttpFetchError ? err.code : err.message });
    if (!fallbackName) return null;
    return buildResult({ name: fallbackName, url: originUrl });
  }

  const state = parseApolloState(html);
  if (!state) {
    log("METADATA_MISSING", { placeId });
    if (!fallbackName) return null;
    return buildResult({ name: fallbackName, url: originUrl });
  }

  const detail = findPlaceDetailBase(state, placeId);
  const name = (detail && detail.name) || fallbackName;
  if (!name) {
    log("NAME_EXTRACTION_FAILED", { placeId });
    return null;
  }

  const coordinate = detail && detail.coordinate;
  const latitude = coordinate && coordinate.y ? Number(coordinate.y) : null;
  const longitude = coordinate && coordinate.x ? Number(coordinate.x) : null;

  return buildResult({
    name,
    image: findRepresentativeImage(state),
    address: (detail && (detail.roadAddress || detail.address)) || "",
    category: guessCategory(`${(detail && detail.category) || ""} ${name}`),
    description: (detail && Array.isArray(detail.microReviews) && detail.microReviews[0]) || "",
    url: originUrl,
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
  });
}
