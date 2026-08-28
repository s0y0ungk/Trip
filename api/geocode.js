import { handleGeocodeRequest } from "../src/server/middleware.js";

/**
 * Vercel serverless function for GET /api/geocode. Same story as
 * api/places/import.js — the Vite dev/preview plugin version of this route
 * never ran in production; this is the real entry point there, reusing the
 * same handler unchanged.
 */
export default function handler(req, res) {
  return handleGeocodeRequest(req, res);
}
