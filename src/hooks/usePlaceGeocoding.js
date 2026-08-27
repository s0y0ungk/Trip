import { useEffect, useRef } from "react";
import { resolveLocation } from "../services/geocoding";

const REQUEST_GAP_MS = 1100; // stays under Nominatim's ~1 request/second guideline

/**
 * Best-effort background geocoding for places that don't have coordinates
 * yet: resolves each one's "name + destination" via the geocoding proxy and
 * persists whatever succeeds back into placesList (through onResolved) so
 * it doesn't need to be looked up again. Requests are spaced out rather than
 * fired all at once. Places that can't be resolved are silently left
 * without coordinates — the map already handles that (see TripMap's
 * empty/partial states) rather than treating it as an error.
 */
export function usePlaceGeocoding(places, destination, onResolved) {
  const attempted = useRef(new Set());

  useEffect(() => {
    if (!destination) return undefined;

    const pending = places.filter(
      (place) =>
        typeof place.latitude !== "number" && typeof place.longitude !== "number" && !attempted.current.has(place.id)
    );
    if (pending.length === 0) return undefined;

    let cancelled = false;

    (async () => {
      for (const place of pending) {
        if (cancelled) return;
        attempted.current.add(place.id);
        const location = await resolveLocation(`${place.name} ${destination}`);
        if (cancelled) return;
        if (location) {
          onResolved(place.id, { latitude: location.latitude, longitude: location.longitude });
        }
        await new Promise((resolve) => setTimeout(resolve, REQUEST_GAP_MS));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [places, destination, onResolved]);
}
