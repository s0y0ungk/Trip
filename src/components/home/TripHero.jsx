import Icon from "../common/Icon";
import Cloud from "../common/Cloud";
import AirplaneDecoration from "../common/AirplaneDecoration";
import WeatherBadge from "../weather/WeatherBadge";
import { getTodayScheduleDate } from "../../utils/trip";

function TripHero({ tripInfo }) {
  const weatherDate = getTodayScheduleDate(tripInfo.startDate, tripInfo.endDate);

  return (
    <section className="hero">
      <p className="hero-label">
        OUR LITTLE TRIP <Icon name="plane" size={14} />
      </p>
      <h1 className="hero-title">{tripInfo.name || "TRIP"}</h1>
      <p className="hero-sub">{tripInfo.destination || "우리의 여행을 계획해요"}</p>

      <AirplaneDecoration className="hero-decoration" />

      <div className="hero-image">
        <span className="hero-image-sun" />
        <Cloud tone="white" className="hero-image-cloud-1" />
        <Cloud tone="white" className="hero-image-cloud-2" />
        <AirplaneDecoration className="hero-image-flightpath" />
        <span className="hero-image-horizon" />
        {tripInfo.destination && (
          <div className="hero-image-caption">
            <Icon name="calendar" size={14} />
            <span>{tripInfo.destination}</span>
          </div>
        )}
        {weatherDate && (
          <div className="hero-weather">
            <WeatherBadge
              destination={tripInfo.destination}
              startDate={tripInfo.startDate}
              endDate={tripInfo.endDate}
              date={weatherDate}
              variant="card"
            />
          </div>
        )}
      </div>
    </section>
  );
}

export default TripHero;
