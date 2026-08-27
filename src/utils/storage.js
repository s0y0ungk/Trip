export const STORAGE_KEY = "trip-app-state";
export const STORAGE_VERSION = 1;

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads the persisted trip state from localStorage. Any missing key,
 * malformed JSON, unexpected shape, or unavailable localStorage (private
 * browsing, disabled storage) falls back to `defaults` field-by-field so
 * the app always starts from a valid state instead of crashing.
 */
export function loadTripState(defaults) {
  let raw;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return defaults;
  }

  if (!raw) return defaults;

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaults;
  }

  if (!isPlainObject(parsed)) return defaults;

  // parsed.version is unused for now (nothing to migrate yet) — once the
  // saved shape changes, branch on it here to transform older payloads
  // before merging them with `defaults` below.

  return {
    tripInfo: isPlainObject(parsed.tripInfo) ? parsed.tripInfo : defaults.tripInfo,
    itineraryDays: Array.isArray(parsed.itineraryDays) ? parsed.itineraryDays : defaults.itineraryDays,
    placesList: Array.isArray(parsed.placesList) ? parsed.placesList : defaults.placesList,
    expenseItems: Array.isArray(parsed.expenseItems) ? parsed.expenseItems : defaults.expenseItems,
    checklistItems: Array.isArray(parsed.checklistItems) ? parsed.checklistItems : defaults.checklistItems,
  };
}

/** Persists the trip state under one namespaced key. Fails silently if
 * localStorage is unavailable — the app keeps working in-memory either way. */
export function saveTripState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, ...state }));
  } catch {
    // Quota exceeded, private mode, or storage disabled — nothing to do.
  }
}
