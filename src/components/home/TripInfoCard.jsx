import Icon from "../common/Icon";
import { formatWon } from "../../data/mockData";
import { isTripEmpty, formatDateLabel, countTripDays, getDDayLabel } from "../../utils/trip";

function TripInfoCard({ tripInfo, placesCount, budget, onViewSummary, onCreateTrip, onShare }) {
  if (isTripEmpty(tripInfo)) {
    return (
      <section className="trip-info-card card card-pad-lg card-hover trip-info-empty">
        <p className="trip-info-empty-message">아직 여행을 만들지 않았어요 ✈️</p>
        <button type="button" className="btn btn-primary btn-block" onClick={onCreateTrip}>
          + 새로운 여행 만들기
        </button>
      </section>
    );
  }

  const days = countTripDays(tripInfo.startDate, tripInfo.endDate);
  const dDayLabel = getDDayLabel(tripInfo.startDate, tripInfo.endDate);

  return (
    <section className="trip-info-card card card-pad-lg card-hover">
      <div className="trip-info-top">
        <span className="trip-info-date">
          {formatDateLabel(tripInfo.startDate)} — {formatDateLabel(tripInfo.endDate)}
        </span>
        <div className="trip-info-top-actions">
          {dDayLabel && <span className="chip is-active">{dDayLabel}</span>}
          <button type="button" className="icon-btn trip-edit-btn" aria-label="여행 정보 수정" onClick={onCreateTrip}>
            <Icon name="edit" size={16} />
          </button>
        </div>
      </div>

      <div className="trip-info-stats">
        <div className="stat">
          <strong>{days}</strong>
          <span>DAYS</span>
        </div>
        <div className="stat">
          <strong>{placesCount}</strong>
          <span>PLACES</span>
        </div>
        <div className="stat">
          <strong>{formatWon(budget)}</strong>
          <span>BUDGET</span>
        </div>
      </div>

      <button type="button" className="btn btn-primary btn-block" onClick={onViewSummary}>
        여행 요약 보기
      </button>
      <button type="button" className="btn btn-outline btn-block" onClick={onShare}>
        여행 공유하기 ↗
      </button>
    </section>
  );
}

export default TripInfoCard;
