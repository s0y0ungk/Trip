import { useState } from "react";
import DateTabs from "../../components/itinerary/DateTabs";
import Timeline from "../../components/itinerary/Timeline";
import ScheduleModal from "../../components/itinerary/ScheduleModal";
import WeatherBadge from "../../components/weather/WeatherBadge";
import Icon from "../../components/common/Icon";
import { getTripDateRange, getDateParts } from "../../utils/trip";
import { sortItemsByTime } from "../../utils/schedule";

function ItineraryPage({
  tripInfo,
  itineraryDays,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  placesList,
  checklistItems,
  expenseItems,
}) {
  const dateRange = getTripDateRange(tripInfo.startDate, tripInfo.endDate);

  const [activeDate, setActiveDate] = useState(dateRange[0] ?? null);
  const [modalState, setModalState] = useState({ open: false, editingItem: null });

  const currentDate = dateRange.includes(activeDate) ? activeDate : dateRange[0] ?? null;

  const dayEntry = itineraryDays.find((day) => day.date === currentDate);
  const items = sortItemsByTime(dayEntry?.items ?? []);

  const tabs = dateRange.map((date) => {
    const { day, weekday } = getDateParts(date);
    return { id: date, day, weekday };
  });

  const openAddModal = () => setModalState({ open: true, editingItem: null });
  const openEditModal = (item) => setModalState({ open: true, editingItem: item });
  const closeModal = () => setModalState({ open: false, editingItem: null });

  const handleSubmitSchedule = (values) => {
    if (!currentDate) return;
    const { prepTitles, expenseDraft, ...scheduleFields } = values;
    const extras = { prepTitles, expenseDraft };
    if (modalState.editingItem) {
      onUpdateSchedule(currentDate, modalState.editingItem.id, scheduleFields, extras);
    } else {
      onAddSchedule(currentDate, { id: `schedule-${Date.now()}`, ...scheduleFields }, extras);
    }
    closeModal();
  };

  const handleDeleteSchedule = (itemId) => {
    if (!currentDate) return;
    onDeleteSchedule(currentDate, itemId);
  };

  return (
    <div className="page-itinerary container">
      <h1 className="page-title">일정</h1>

      {dateRange.length > 0 ? (
        <>
          <div className="itinerary-date-row">
            <DateTabs days={tabs} activeId={currentDate} onSelect={setActiveDate} />
            {currentDate && (
              <WeatherBadge
                destination={tripInfo.destination}
                startDate={tripInfo.startDate}
                endDate={tripInfo.endDate}
                date={currentDate}
                variant="compact"
              />
            )}
          </div>

          <div className="itinerary-body">
            {items.length > 0 ? (
              <>
                <div className="itinerary-add-row">
                  <button type="button" className="btn btn-outline itinerary-add-btn" onClick={openAddModal}>
                    <Icon name="plus" size={16} /> 일정 추가
                  </button>
                </div>
                <Timeline
                  items={items}
                  variant="full"
                  placesList={placesList}
                  onEdit={openEditModal}
                  onDelete={handleDeleteSchedule}
                />
              </>
            ) : (
              <div className="itinerary-empty">
                <p className="text-secondary text-sm">아직 등록된 일정이 없어요 ✈️</p>
                <button type="button" className="btn btn-primary" onClick={openAddModal}>
                  + 첫 일정 추가
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="text-secondary text-sm">여행을 먼저 만들어주세요. 홈에서 새로운 여행을 시작할 수 있어요.</p>
      )}

      <ScheduleModal
        open={modalState.open}
        onClose={closeModal}
        onSubmit={handleSubmitSchedule}
        initialValues={modalState.editingItem}
        placesList={placesList}
        checklistItems={checklistItems}
        expenseItems={expenseItems}
      />
    </div>
  );
}

export default ItineraryPage;
