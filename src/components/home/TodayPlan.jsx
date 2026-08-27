import Timeline from "../itinerary/Timeline";
import { getTodayScheduleDate, getDateParts } from "../../utils/trip";
import { sortItemsByTime } from "../../utils/schedule";

function TodayPlan({ tripInfo, itineraryDays, placesList, onAddSchedule }) {
  const targetDate = getTodayScheduleDate(tripInfo.startDate, tripInfo.endDate);
  const day = targetDate ? itineraryDays.find((entry) => entry.date === targetDate) : null;
  const items = day ? sortItemsByTime(day.items) : [];
  const { day: dayLabel, weekday } = targetDate ? getDateParts(targetDate) : { day: "", weekday: "" };

  return (
    <section className="today-plan">
      <div className="section-head">
        <h2 className="section-title">TODAY&apos;S PLAN</h2>
        {targetDate && (
          <span className="text-secondary text-sm">
            {dayLabel} {weekday}
          </span>
        )}
      </div>

      {items.length > 0 ? (
        <Timeline items={items} variant="compact" placesList={placesList} />
      ) : targetDate ? (
        <div className="today-plan-empty">
          <p className="text-secondary text-sm">오늘 등록된 일정이 없어요.</p>
          <button type="button" className="btn btn-outline" onClick={onAddSchedule}>
            일정 추가
          </button>
        </div>
      ) : (
        <p className="text-secondary text-sm">아직 등록된 일정이 없어요.</p>
      )}
    </section>
  );
}

export default TodayPlan;
