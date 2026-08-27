import { useEffect } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import MapMarker from "./MapMarker";
import Icon from "../common/Icon";

function hasCoords(place) {
  return typeof place.latitude === "number" && typeof place.longitude === "number";
}

function FitToMarkers({ places }) {
  const map = useMap();

  useEffect(() => {
    if (places.length === 0) return;
    if (places.length === 1) {
      map.setView([places[0].latitude, places[0].longitude], 13);
      return;
    }
    const bounds = places.map((place) => [place.latitude, place.longitude]);
    map.fitBounds(bounds, { padding: [32, 32] });
  }, [map, places]);

  return null;
}

function TripMap({ places, onSelectPlace }) {
  const located = places.filter(hasCoords);
  const missingCount = places.length - located.length;

  if (located.length === 0) {
    return (
      <div className="trip-map-empty">
        <Icon name="mapPin" size={28} />
        <p className="text-secondary text-sm">
          {places.length === 0 ? "아직 지도에 표시할 장소가 없어요." : "위치 정보가 없는 장소가 있어요."}
        </p>
      </div>
    );
  }

  return (
    <div className="trip-map">
      <MapContainer center={[located[0].latitude, located[0].longitude]} zoom={12} scrollWheelZoom={false}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FitToMarkers places={located} />
        {located.map((place) => (
          <MapMarker key={place.id} place={place} onSelect={onSelectPlace} />
        ))}
      </MapContainer>
      {missingCount > 0 && (
        <p className="trip-map-notice text-secondary text-xs">위치 정보가 없는 장소가 있어요. ({missingCount}개)</p>
      )}
    </div>
  );
}

export default TripMap;
