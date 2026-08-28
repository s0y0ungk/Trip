import { useEffect, useState } from "react";
import Icon from "../common/Icon";
import DateTabs from "./DateTabs";
import { getDateParts, getTripDateRange } from "../../utils/trip";

/** Lightweight date-picker sheet used by PlaceCard's "+" button — reuses
 * DateTabs (same as the itinerary page) so the picker looks and behaves
 * consistently, then hands the chosen date back to the caller to build and
 * submit the actual schedule item via the existing addSchedule flow. */
function AddPlaceToScheduleModal({ open, place, tripInfo, onClose, onConfirm }) {
  const dateRange = getTripDateRange(tripInfo?.startDate, tripInfo?.endDate);
  const [selectedDate, setSelectedDate] = useState(dateRange[0] ?? null);

  // Re-seed the selected date each time the modal opens, same reset pattern
  // as ScheduleModal/CreateTripModal.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSelectedDate(dateRange[0] ?? null);
  }

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!place) return null;

  const tabs = dateRange.map((date) => {
    const { day, weekday } = getDateParts(date);
    return { id: date, day, weekday };
  });

  const handleConfirm = () => {
    if (!selectedDate) return;
    onConfirm(selectedDate);
  };

  return (
    <div className={`modal-overlay${open ? " is-open" : ""}`} onClick={onClose} aria-hidden={!open}>
      <div
        className="modal-sheet card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-to-schedule-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="modal-handle" aria-hidden="true" />

        <div className="modal-header">
          <h2 id="add-to-schedule-title" className="modal-title">
            {place.name} 일정에 추가
          </h2>
          <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        {tabs.length > 0 ? (
          <>
            <p className="text-secondary text-sm">추가할 날짜를 선택해주세요.</p>
            <DateTabs days={tabs} activeId={selectedDate} onSelect={setSelectedDate} />
          </>
        ) : (
          <p className="text-secondary text-sm">
            여행을 먼저 만들어주세요. 홈에서 새로운 여행을 시작할 수 있어요.
          </p>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            취소
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={!selectedDate}>
            일정에 추가
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddPlaceToScheduleModal;
