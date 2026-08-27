function DateTabs({ days, activeId, onSelect }) {
  return (
    <div className="date-tabs" role="tablist" aria-label="날짜 선택">
      {days.map((day) => {
        const isActive = day.id === activeId;
        return (
          <button
            key={day.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`date-tab${isActive ? " is-active" : ""}`}
            onClick={() => onSelect(day.id)}
          >
            <span className="date-tab-day">{day.day}</span>
            <span className="date-tab-weekday">{day.weekday}</span>
          </button>
        );
      })}
    </div>
  );
}

export default DateTabs;
