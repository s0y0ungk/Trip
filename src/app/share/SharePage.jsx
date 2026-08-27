import { useEffect, useState } from "react";
import Header from "../../components/common/Header";
import TripHero from "../../components/home/TripHero";
import Timeline from "../../components/itinerary/Timeline";
import PlaceCard from "../../components/places/PlaceCard";
import TripMap from "../../components/map/TripMap";
import WeatherBadge from "../../components/weather/WeatherBadge";
import ExpenseSummary from "../../components/expenses/ExpenseSummary";
import ChecklistItem from "../../components/checklist/ChecklistItem";
import { getSharedTripByToken } from "../../services/tripRepository";
import { getTripDateRange, getDateParts } from "../../utils/trip";
import { sortItemsByTime } from "../../utils/schedule";
import { groupExpensesByCategory } from "../../utils/expenses";
import { formatWon, calcTotalExpense } from "../../data/mockData";

const STATE_MESSAGES = {
  loading: "여행 정보를 불러오는 중...",
  not_found: "공유 링크를 찾을 수 없어요.",
  inactive: "이 공유 링크는 더 이상 사용할 수 없어요.",
  error: "여행 정보를 불러오지 못했어요.",
};

/** Read-only view of a trip reached via /share/:token — no login, no
 * mutation of any kind. Enforcement itself is entirely server-side (the
 * get_shared_trip() function + RLS, see the 0002 migration); this page
 * just renders whatever it's handed using the same presentational
 * components as the main app, with add/edit/delete omitted or passed
 * `readOnly`. */
function SharePage({ token }) {
  const [state, setState] = useState({ status: "loading" });

  // A share link is a bearer secret — keep it out of search engines.
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    const previous = meta.content;
    meta.content = "noindex, nofollow";
    return () => {
      meta.content = previous;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getSharedTripByToken(token).then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state.status !== "ok") {
    return (
      <div className="app-shell">
        <Header />
        <main className="app-main">
          <div className="page-share container share-status">
            <p className="text-secondary">{STATE_MESSAGES[state.status] || STATE_MESSAGES.error}</p>
          </div>
        </main>
      </div>
    );
  }

  const { tripInfo, itineraryDays, placesList, expenseItems, checklistItems } = state;
  const dateRange = getTripDateRange(tripInfo.startDate, tripInfo.endDate);
  const expenseByCategory = groupExpensesByCategory(expenseItems);
  const checklistDone = checklistItems.filter((item) => item.checked).length;

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <div className="page-share container">
          <div className="share-page-title">
            <h1 className="page-title">공유된 여행</h1>
            <span className="share-readonly-badge">
              <span aria-hidden="true">🔒</span> 읽기 전용
            </span>
          </div>

          <TripHero tripInfo={tripInfo} />

          {dateRange.length > 0 && (
            <section className="share-section">
              <h2 className="share-section-title">📅 일정</h2>
              {dateRange.map((date) => {
                const dayEntry = itineraryDays.find((entry) => entry.date === date);
                const items = sortItemsByTime(dayEntry?.items ?? []);
                const { day: dayLabel, weekday } = getDateParts(date);
                return (
                  <div className="share-day" key={date}>
                    <div className="share-day-header">
                      <span className="share-day-label">
                        {dayLabel} {weekday}
                      </span>
                      <WeatherBadge
                        destination={tripInfo.destination}
                        startDate={tripInfo.startDate}
                        endDate={tripInfo.endDate}
                        date={date}
                        variant="compact"
                      />
                    </div>
                    {items.length > 0 ? (
                      <Timeline items={items} variant="compact" placesList={placesList} />
                    ) : (
                      <p className="text-secondary text-sm">등록된 일정이 없어요.</p>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          <section className="share-section">
            <h2 className="share-section-title">📍 장소 목록</h2>
            {placesList.length > 0 ? (
              <div className="place-list">
                {placesList.map((place) => (
                  <PlaceCard key={place.id} place={place} readOnly />
                ))}
              </div>
            ) : (
              <p className="text-secondary text-sm">아직 추가한 장소가 없어요.</p>
            )}
          </section>

          <section className="share-section">
            <h2 className="share-section-title">🗺️ 여행 지도</h2>
            <TripMap places={placesList} />
          </section>

          <section className="share-section">
            <h2 className="share-section-title">💰 예상 경비</h2>
            <ExpenseSummary total={calcTotalExpense(expenseItems)} />
            <div className="share-expense-breakdown">
              {expenseByCategory.length > 0 ? (
                expenseByCategory.map((category) => (
                  <div className="summary-row" key={category.value}>
                    <span>
                      {category.icon} {category.label}
                    </span>
                    <span>{formatWon(category.total)}</span>
                  </div>
                ))
              ) : (
                <p className="text-secondary text-sm">등록된 경비 항목이 없어요.</p>
              )}
            </div>
          </section>

          <section className="share-section">
            <h2 className="share-section-title">🎒 준비물</h2>
            {checklistItems.length > 0 ? (
              <>
                <p className="text-secondary text-sm">
                  {checklistDone} / {checklistItems.length} 완료
                </p>
                <div className="checklist">
                  {checklistItems.map((item) => (
                    <ChecklistItem key={item.id} item={item} readOnly />
                  ))}
                </div>
              </>
            ) : (
              <p className="text-secondary text-sm">준비물이 없어요.</p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default SharePage;
