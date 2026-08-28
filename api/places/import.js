import { handleImportRequest } from "../../src/server/middleware.js";

/**
 * Vercel serverless function for POST /api/places/import.
 *
 * The place-import logic already lives behind a Vite dev/preview server
 * plugin (src/server/middleware.js + placesApiPlugin), which only runs
 * inside Vite's own Node process — `vite dev`/`vite preview`. In
 * production, Vercel serves the built `dist/` output as static files with
 * no Vite process behind it, so that plugin was never reachable there: a
 * POST to /api/places/import had nothing real to route to. This file is
 * the actual production entry point Vercel's zero-config `/api` convention
 * picks up — it reuses the exact same handler (and therefore the exact
 * same Naver/OG import logic) rather than reimplementing anything.
 */
export default function handler(req, res) {
  return handleImportRequest(req, res);
}
