import { useEffect, useState } from "react";
import { resolveLocation } from "../services/geocoding";
import { fetchTripWeather } from "../services/weather";

const IDLE = { status: "idle", byDate: {} };
const LOADING = { status: "loading", byDate: {} };

function buildKey(destination, startDate, endDate) {
  return destination && startDate && endDate ? `${destination}::${startDate}::${endDate}` : null;
}

/**
 * Resolves `destination` to coordinates (via the geocoding service — never
 * stored on tripInfo itself, per TRIP's "location resolver, not a saved
 * field" design) and fetches the trip's daily forecast in one shot.
 *
 * Returns { status: 'idle' | 'loading' | 'success' | 'empty' | 'error', byDate }.
 * 'empty' means the API responded but the trip's dates are outside its
 * forecast window; 'error' means the request itself failed (network, geocoding
 * miss, etc).
 */
export function useTripWeather(destination, startDate, endDate) {
  const key = buildKey(destination, startDate, endDate);

  const [state, setState] = useState(key ? LOADING : IDLE);

  // Reset to loading/idle the moment the trip identity changes — done
  // synchronously during render (React's recommended pattern), so the
  // effect below only ever calls setState after a real async result.
  const [trackedKey, setTrackedKey] = useState(key);
  if (key !== trackedKey) {
    setTrackedKey(key);
    setState(key ? LOADING : IDLE);
  }

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;

    (async () => {
      const location = await resolveLocation(destination);
      if (cancelled) return;
      if (!location) {
        setState({ status: "error", byDate: {} });
        return;
      }

      const weather = await fetchTripWeather(location.latitude, location.longitude, startDate, endDate);
      if (cancelled) return;
      setState(weather);
    })();

    return () => {
      cancelled = true;
    };
  }, [key, destination, startDate, endDate]);

  return state;
}
