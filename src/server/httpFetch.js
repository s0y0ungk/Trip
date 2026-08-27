export const FETCH_TIMEOUT_MS = 8000;
export const USER_AGENT = "Mozilla/5.0 (compatible; TripPlaceBot/1.0; +https://example.invalid/bot)";
const DEFAULT_MAX_BODY_BYTES = 2_000_000; // 2MB cap while reading the response body

export class HttpFetchError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code; // "TIMEOUT" | "FETCH_FAILED" | "NOT_HTML"
  }
}

/**
 * Fetches a URL and returns its HTML body (up to maxBodyBytes), with a
 * timeout and a text/html content-type check. Shared by the generic Open
 * Graph importer and the Naver place-detail fetcher so both get the same
 * timeout/size/UA behavior.
 */
export async function fetchHtml(url, { timeoutMs = FETCH_TIMEOUT_MS, maxBodyBytes = DEFAULT_MAX_BODY_BYTES } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new HttpFetchError("TIMEOUT", "request timed out");
    }
    throw new HttpFetchError("FETCH_FAILED", err.message || "fetch failed");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new HttpFetchError("FETCH_FAILED", `unexpected status ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html") && !contentType.includes("xml")) {
    throw new HttpFetchError("NOT_HTML", `unexpected content-type ${contentType}`);
  }

  const reader = response.body?.getReader?.();
  if (!reader) {
    return { html: await response.text(), finalUrl: response.url || url.toString() };
  }

  const decoder = new TextDecoder();
  let html = "";
  let bytesRead = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytesRead += value.byteLength;
    html += decoder.decode(value, { stream: true });
    if (bytesRead >= maxBodyBytes) {
      await reader.cancel();
      break;
    }
  }
  return { html, finalUrl: response.url || url.toString() };
}

/** Resolves redirects (e.g. naver.me short links) to a final URL without
 * downloading/buffering the destination page's body. */
export async function resolveFinalUrl(url, { timeoutMs = 5000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT },
    });
    if (response.body) {
      await response.body.cancel().catch(() => {});
    }
    if (!response.url) {
      throw new HttpFetchError("FETCH_FAILED", "no final url returned");
    }
    return new URL(response.url);
  } catch (err) {
    if (err instanceof HttpFetchError) throw err;
    if (err.name === "AbortError") {
      throw new HttpFetchError("TIMEOUT", "redirect resolution timed out");
    }
    throw new HttpFetchError("FETCH_FAILED", err.message || "redirect resolution failed");
  } finally {
    clearTimeout(timer);
  }
}
