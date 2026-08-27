import { assertSafeUrl, UrlValidationError, UrlUnreachableError } from "./urlGuard.js";
import { extractMeta, decodeEntities } from "./extractMeta.js";
import { guessCategory } from "./categorize.js";
import { detectMapProvider, enrichWithMapProvider } from "./mapProviders.js";

const FETCH_TIMEOUT_MS = 8000;
const USER_AGENT = "Mozilla/5.0 (compatible; TripPlaceBot/1.0; +https://example.invalid/bot)";
const MAX_BODY_BYTES = 2_000_000; // 2MB cap while reading the response body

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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new PlaceImportError("TIMEOUT", "장소 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.");
    }
    throw new PlaceImportError("FETCH_FAILED", "장소 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new PlaceImportError("FETCH_FAILED", "이 링크에서는 장소 정보를 가져오지 못했어요.");
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html") && !contentType.includes("xml")) {
    throw new PlaceImportError("NOT_HTML", "이 링크에서는 장소 정보를 가져오지 못했어요.");
  }

  const reader = response.body?.getReader?.();
  if (!reader) {
    return response.text();
  }

  const decoder = new TextDecoder();
  let html = "";
  let bytesRead = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytesRead += value.byteLength;
    html += decoder.decode(value, { stream: true });
    if (bytesRead >= MAX_BODY_BYTES) {
      await reader.cancel();
      break;
    }
  }
  return html;
}

/**
 * Fetches a place page and extracts a normalized place record. First-pass
 * implementation reads Open Graph / basic metadata only (no map-provider
 * scraping), with an extension point (mapProviders.js) for a real map API
 * once an API key is configured.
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
  const providerResult = await enrichWithMapProvider(provider, parsedUrl);
  if (providerResult) {
    return providerResult;
  }

  const html = await fetchHtml(parsedUrl);
  const meta = extractMeta(html);

  const name = decodeEntities(meta.ogTitle || meta.title || "").trim();
  const description = decodeEntities(meta.ogDescription || meta.metaDescription || "").trim();
  const image = resolveUrl(meta.ogImage, parsedUrl);
  const category = guessCategory(`${name} ${description}`);

  if (!name && !description && !image) {
    throw new PlaceImportError("NO_DATA", "이 링크에서는 장소 정보를 가져오지 못했어요.");
  }

  return {
    name,
    image,
    address: "",
    category,
    description,
    url: resolveUrl(meta.ogUrl, parsedUrl) || parsedUrl.toString(),
  };
}
