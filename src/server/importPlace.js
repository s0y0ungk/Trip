import { assertSafeUrl, UrlValidationError, UrlUnreachableError } from "./urlGuard.js";
import { extractMeta, decodeEntities } from "./extractMeta.js";
import { guessCategory } from "./categorize.js";
import { detectMapProvider, enrichWithMapProvider } from "./mapProviders.js";
import { fetchHtml as fetchHtmlRaw, HttpFetchError } from "./httpFetch.js";

const FETCH_ERROR_MESSAGES = {
  TIMEOUT: "장소 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.",
  FETCH_FAILED: "이 링크에서는 장소 정보를 가져오지 못했어요.",
  NOT_HTML: "이 링크에서는 장소 정보를 가져오지 못했어요.",
};

export class PlaceImportError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function resolveUrl(value, base) {
  if (!value) return "";
  try {
    return new URL(value, base).toString();
  } catch {
    return "";
  }
}

async function fetchHtml(parsedUrl) {
  try {
    const { html } = await fetchHtmlRaw(parsedUrl);
    return html;
  } catch (err) {
    if (err instanceof HttpFetchError) {
      console.error(`[places-import] HTML_FETCH_FAILED (${err.code})`, { url: parsedUrl.toString(), reason: err.message });
      throw new PlaceImportError(err.code, FETCH_ERROR_MESSAGES[err.code] || FETCH_ERROR_MESSAGES.FETCH_FAILED);
    }
    throw err;
  }
}

/**
 * Fetches a place page and extracts a normalized place record. Naver map
 * links are handled by a dedicated scraper (mapProviders.js -> naverPlace.js,
 * no API key needed); everything else falls back to generic Open Graph /
 * basic metadata, with an extension point for a real Google Places API
 * lookup once GOOGLE_MAPS_API_KEY is configured.
 */
export async function importPlaceFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) {
    throw new PlaceImportError("INVALID_URL", "올바른 링크를 입력해주세요.");
  }

  let parsedUrl;
  try {
    parsedUrl = await assertSafeUrl(rawUrl.trim());
  } catch (err) {
    if (err instanceof UrlValidationError) {
      throw new PlaceImportError("INVALID_URL", "올바른 링크를 입력해주세요.");
    }
    if (err instanceof UrlUnreachableError) {
      throw new PlaceImportError("NO_DATA", "이 링크에서는 장소 정보를 가져오지 못했어요.");
    }
    throw err;
  }

  const provider = detectMapProvider(parsedUrl);
  if (provider) {
    try {
      const providerResult = await enrichWithMapProvider(provider, parsedUrl);
      if (providerResult) {
        return providerResult;
      }
    } catch (err) {
      console.error("[places-import] PROVIDER_ERROR", { provider, url: parsedUrl.toString(), reason: err.message });
      // fall through to generic Open Graph scraping below
    }
  }

  const html = await fetchHtml(parsedUrl);
  const meta = extractMeta(html);

  const name = decodeEntities(meta.ogTitle || meta.title || "").trim();
  const description = decodeEntities(meta.ogDescription || meta.metaDescription || "").trim();
  const image = resolveUrl(meta.ogImage, parsedUrl);
  const category = guessCategory(`${name} ${description}`);

  if (!name && !description && !image) {
    console.error("[places-import] METADATA_MISSING", { url: parsedUrl.toString() });
    throw new PlaceImportError("NO_DATA", "이 링크에서는 장소 정보를 가져오지 못했어요.");
  }
  if (!name) {
    console.error("[places-import] NAME_EXTRACTION_FAILED", { url: parsedUrl.toString() });
  }

  return {
    name,
    image,
    address: "",
    category,
    description,
    url: resolveUrl(meta.ogUrl, parsedUrl) || parsedUrl.toString(),
    latitude: null,
    longitude: null,
  };
}
