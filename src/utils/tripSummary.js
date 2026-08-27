import { checklistItems, calcTotalExpense } from "../data/mockData";
import { formatDateLabel, countTripDays, getTripDateRange } from "./trip";
import { groupExpensesByCategory } from "./expenses";

/**
 * Derives the "여행 요약" view model from the same state the rest of the
 * app renders from (tripInfo, itineraryDays, placesList, expenseItems,
 * checkedIds — all owned by App.jsx and persisted to localStorage) so the
 * summary always reflects live data instead of a separately hardcoded
 * snapshot. checklistItems (the fixed item list, not its checked state)
 * still comes from mockData since it isn't part of the persisted state.
 */
export function buildTripSummary({ tripInfo, itineraryDays, placesList, expenseItems, checkedIds }) {
  // Built from the trip's own date range (not just whichever days happen to
  // have an itineraryDays entry) so a day with zero items still shows up as
  // "0개 일정" instead of being silently omitted.
  const scheduleByDay = getTripDateRange(tripInfo.startDate, tripInfo.endDate).map((date) => {
    const day = itineraryDays.find((entry) => entry.date === date);
    return { id: date, label: formatDateLabel(date), count: day ? day.items.length : 0 };
  });

  const checklistTotal = checklistItems.length;
  const checklistDone = checkedIds.length;
  const checklistPercent = checklistTotal ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  return {
    name: tripInfo.name,
    destination: tripInfo.destination,
    startDate: tripInfo.startDate,
    endDate: tripInfo.endDate,
    startLabel: formatDateLabel(tripInfo.startDate),
    endLabel: formatDateLabel(tripInfo.endDate),
    days: countTripDays(tripInfo.startDate, tripInfo.endDate),
    placesCount: placesList.length,
    budget: calcTotalExpense(expenseItems),
    scheduleByDay,
    placeNames: placesList.map((place) => place.name),
    expenseByCategory: groupExpensesByCategory(expenseItems),
    checklistDone,
    checklistTotal,
    checklistPercent,
  };
}
