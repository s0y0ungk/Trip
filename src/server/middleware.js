import { importPlaceFromUrl, PlaceImportError } from "./importPlace.js";
import { geocode, GeocodeError } from "./geocodeProxy.js";

const STATUS_BY_CODE = {
  INVALID_URL: 400,
  NO_DATA: 422,
  NOT_HTML: 422,
  FETCH_FAILED: 502,
  TIMEOUT: 504,
};

function readJsonBody(req) {
  // Vercel's Node.js serverless runtime pre-parses the request body into
  // req.body before the handler ever runs (the underlying stream is
  // already consumed by then, so req.on("data") would never fire there) —
  // Vite's raw dev/preview middleware has no such helper, req.body is
  // undefined, and the manual stream read below is what actually runs.
  if (req.body !== undefined) {
    return Promise.resolve(typeof req.body === "string" ? JSON.parse(req.body) : req.body);
  }

  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

/** POST /api/places/import handler — shared by Vite's dev/preview servers
 * (via the plugin below) and the Vercel serverless function at
 * api/places/import.js (production, where Vite's own server doesn't run). */
export async function handleImportRequest(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: true, code: "METHOD_NOT_ALLOWED", message: "허용되지 않은 요청입니다." });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: true, code: "INVALID_BODY", message: "올바른 링크를 입력해주세요." });
    return;
  }

  try {
    const place = await importPlaceFromUrl(body?.url);
    sendJson(res, 200, place);
  } catch (err) {
    if (err instanceof PlaceImportError) {
      sendJson(res, STATUS_BY_CODE[err.code] || 500, { error: true, code: err.code, message: err.message });
      return;
    }
    sendJson(res, 500, {
      error: true,
      code: "UNKNOWN",
      message: "장소 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.",
    });
  }
}

function registerPlacesApi(server) {
  server.middlewares.use("/api/places/import", (req, res) => {
    handleImportRequest(req, res);
  });
}

/** Vite plugin exposing the place-import API without a separate server
 * process — works for both `vite dev` and `vite preview`. */
export function placesApiPlugin() {
  return {
    name: "trip-places-api",
    configureServer(server) {
      registerPlacesApi(server);
    },
    configurePreviewServer(server) {
      registerPlacesApi(server);
    },
  };
}

/** GET /api/geocode?q=... handler — shared by Vite's dev/preview servers and
 * the Vercel serverless function at api/geocode.js (see handleImportRequest
 * above for why production needs a separate entry point). */
export async function handleGeocodeRequest(req, res) {
  if (req.method !== "GET") {
    sendJson(res, 405, { error: true, code: "METHOD_NOT_ALLOWED", message: "허용되지 않은 요청입니다." });
    return;
  }

  const query = new URL(req.url, "http://localhost").searchParams.get("q");

  try {
    const location = await geocode(query);
    sendJson(res, 200, location || {});
  } catch (err) {
    if (err instanceof GeocodeError) {
      sendJson(res, err.code === "INVALID_QUERY" ? 400 : 502, { error: true, code: err.code, message: err.message });
      return;
    }
    sendJson(res, 500, { error: true, code: "UNKNOWN", message: "위치 정보를 불러오지 못했어요." });
  }
}

function registerGeocodeApi(server) {
  server.middlewares.use("/api/geocode", (req, res) => {
    handleGeocodeRequest(req, res);
  });
}

/** Vite plugin proxying Nominatim geocoding (needs a server-set User-Agent
 * a browser fetch() can't provide) — works for both `vite dev` and `vite preview`. */
export function geocodeApiPlugin() {
  return {
    name: "trip-geocode-api",
    configureServer(server) {
      registerGeocodeApi(server);
    },
    configurePreviewServer(server) {
      registerGeocodeApi(server);
    },
  };
}
