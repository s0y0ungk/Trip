import { useMemo } from "react";
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";

// A custom pin built from our own brand color instead of Leaflet's default
// marker image — sidesteps the well-known "broken default icon path" issue
// with bundlers and keeps the map visually consistent with the rest of TRIP.
function createPinIcon() {
  const html = `
    <svg width="30" height="38" viewBox="0 0 30 38" xmlns="http://www.w3.org/2000/svg">
      <path d="M15 37C15 37 28 22.6 28 14.5C28 6.94 22.06 1 15 1C7.94 1 2 6.94 2 14.5C2 22.6 15 37 15 37Z"
        fill="#6FC4E3" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="15" cy="14.5" r="5.5" fill="#FFFFFF"/>
    </svg>`;
  return L.divIcon({
    html,
    className: "trip-map-pin",
    iconSize: [30, 38],
    iconAnchor: [15, 38],
    popupAnchor: [0, -34],
  });
}

function MapMarker({ place, onSelect }) {
  const icon = useMemo(() => createPinIcon(), []);

  return (
    <Marker
      position={[place.latitude, place.longitude]}
      icon={icon}
      eventHandlers={{ click: () => onSelect?.(place) }}
    >
      <Popup>
        <div className="map-popup">
          <p className="map-popup-name">{place.name}</p>
          {place.category && <p className="map-popup-category">{place.category}</p>}
          {place.address && <p className="map-popup-address">{place.address}</p>}
        </div>
      </Popup>
    </Marker>
  );
}

export default MapMarker;
