import { useTripWeather } from "../../hooks/useTripWeather";

/** Compact weather display reused across Home (variant="card"), the
 * itinerary date row (variant="compact"), and the trip summary. Resolves
 * `destination` + fetches the trip's forecast once, then looks up `date`. */
function WeatherBadge({ destination, startDate, endDate, date, variant = "card" }) {
  const { status, byDate } = useTripWeather(destination, startDate, endDate);

  if (status === "idle") return null;

  if (status === "loading") {
    return (
      <div className={`weather-badge weather-badge--${variant}`}>
        <span className="text-secondary text-xs">날씨 정보를 불러오는 중...</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className={`weather-badge weather-badge--${variant}`}>
        <span className="text-secondary text-xs">날씨 정보를 불러오지 못했어요.</span>
      </div>
    );
  }

  const dayWeather = byDate[date];
  if (!dayWeather) {
    return (
      <div className={`weather-badge weather-badge--${variant}`}>
        <span className="text-secondary text-xs">아직 예보가 없어요.</span>
      </div>
    );
  }

  return (
    <div className={`weather-badge weather-badge--${variant}`}>
      <span className="weather-badge-icon">{dayWeather.icon}</span>
      {variant === "card" && <span className="weather-badge-destination">{destination}</span>}
      <span className="weather-badge-temp">{dayWeather.tempMax}°C</span>
      {variant === "card" && <span className="weather-badge-label">{dayWeather.label}</span>}
    </div>
  );
}

export default WeatherBadge;
