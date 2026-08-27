import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import WeatherBadge from "../weather/WeatherBadge";
import { formatWon } from "../../data/mockData";

const VISIBLE_PLACE_COUNT = 5;

function TripSummaryModal({ open, onClose, summary }) {
  const closeButtonRef = useRef(null);
  const [showAllPlaces, setShowAllPlaces] = useState(false);

  // Reset the "더보기" expansion each time the modal transitions closed —
  // done synchronously during render (React's recommended pattern for
  // resetting state on a prop change) rather than in an effect.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setShowAllPlaces(false);
  }

  useEffect(() => {
    if (!open) return undefined;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const visiblePlaces = showAllPlaces ? summary.placeNames : summary.placeNames.slice(0, VISIBLE_PLACE_COUNT);
  const remainingCount = summary.placeNames.length - visiblePlaces.length;

  return (
    <div
      className={`modal-overlay${open ? " is-open" : ""}`}
      onClick={onClose}
      aria-hidden={!open}
    >
      <div
        className="modal-sheet card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-summary-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="modal-handle" aria-hidden="true" />

        <div className="modal-header">
          <h2 id="trip-summary-title" className="modal-title">
            여행 요약
          </h2>
          <button
            type="button"
            ref={closeButtonRef}
            className="icon-btn"
            aria-label="여행 요약 닫기"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="summary-hero-label">
          OUR LITTLE TRIP <Icon name="plane" size={12} />
        </p>
        {summary.name && <p className="summary-trip-name">{summary.name}</p>}
        {summary.destination && <p className="summary-destination">{summary.destination}</p>}
        {summary.startLabel ? (
          <p className="summary-dates">
            {summary.startLabel} — {summary.endLabel}
          </p>
        ) : (
          <p className="summary-dates text-secondary">여행 날짜가 아직 없어요</p>
        )}

        <div className="trip-info-stats summary-stats">
          <div className="stat">
            <strong>{summary.days}</strong>
            <span>DAYS</span>
          </div>
          <div className="stat">
            <strong>{summary.placesCount}</strong>
            <span>PLACES</span>
          </div>
          <div className="stat">
            <strong>{formatWon(summary.budget)}</strong>
            <span>BUDGET</span>
          </div>
        </div>

        {summary.destination && summary.scheduleByDay.length > 0 && (
          <section className="summary-section">
            <h3 className="summary-section-title">🌤️ 날씨</h3>
            <div className="summary-weather-row">
              {summary.scheduleByDay.map((day) => (
                <div className="summary-weather-item" key={day.id}>
                  <span className="text-xs text-secondary">{day.label.split(" ")[0]}</span>
                  <WeatherBadge
                    destination={summary.destination}
                    startDate={summary.startDate}
                    endDate={summary.endDate}
                    date={day.id}
                    variant="compact"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="summary-section">
          <h3 className="summary-section-title">📅 일정</h3>
          {summary.scheduleByDay.length > 0 ? (
            summary.scheduleByDay.map((day) => (
              <div className="summary-row" key={day.id}>
                <span>{day.label}</span>
                <span>{day.count}개 일정</span>
              </div>
            ))
          ) : (
            <p className="summary-places-text text-secondary">등록된 일정이 없어요.</p>
          )}
        </section>

        <section className="summary-section">
          <h3 className="summary-section-title">📍 방문 장소</h3>
          {visiblePlaces.length > 0 ? (
            <p className="summary-places-text">{visiblePlaces.join(" · ")}</p>
          ) : (
            <p className="summary-places-text text-secondary">아직 추가한 장소가 없어요.</p>
          )}
          {remainingCount > 0 && (
            <button type="button" className="summary-more-btn" onClick={() => setShowAllPlaces(true)}>
              + {remainingCount}개 더보기
            </button>
          )}
        </section>

        <section className="summary-section">
          <h3 className="summary-section-title">💰 예상 경비</h3>
          <p className="summary-budget-total">{formatWon(summary.budget)}</p>
          <div className="summary-expense-list">
            {summary.expenseByCategory.length > 0 ? (
              summary.expenseByCategory.map((category) => (
                <div className="summary-row" key={category.value}>
                  <span>
                    {category.icon} {category.label}
                  </span>
                  <span>{formatWon(category.total)}</span>
                </div>
              ))
            ) : (
              <p className="summary-places-text text-secondary">등록된 경비 항목이 없어요.</p>
            )}
          </div>
        </section>

        <section className="summary-section">
          <h3 className="summary-section-title">🎒 준비물</h3>
          <p className="summary-checklist-count">
            {summary.checklistDone} / {summary.checklistTotal} 완료
          </p>
          <div className="checklist-progress-bar">
            <div className="checklist-progress-fill" style={{ "--progress": `${summary.checklistPercent}%` }} />
          </div>
        </section>
      </div>
    </div>
  );
}

export default TripSummaryModal;
