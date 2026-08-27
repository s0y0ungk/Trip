const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/** Converts a "YYYY-MM-DD" string to a day-count since the epoch, computed
 * purely from the calendar digits (no timezone-sensitive Date parsing). */
function toEpochDay(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  return Date.UTC(y, m - 1, d) / 86400000;
}

export function todayISODate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function todayEpochDay() {
  return toEpochDay(todayISODate());
}

export function isTripEmpty(tripInfo) {
  return !tripInfo?.name && !tripInfo?.destination && !tripInfo?.startDate && !tripInfo?.endDate;
}

/** "2026-08-30" -> "08.30 SAT" */
export function formatDateLabel(dateStr) {
  const epochDay = toEpochDay(dateStr);
  if (epochDay == null) return "";
  const [, m, d] = dateStr.split("-");
  const weekday = WEEKDAYS[new Date(epochDay * 86400000).getUTCDay()];
  return `${m}.${d} ${weekday}`;
}

/** Inclusive day count, e.g. 08.30 ~ 09.02 -> 4 days. */
export function countTripDays(startDate, endDate) {
  const start = toEpochDay(startDate);
  const end = toEpochDay(endDate);
  if (start == null || end == null || end < start) return 0;
  return end - start + 1;
}

/** "D-4" before the trip, "D-DAY" on any day within it, "TRIP ENDED" after. */
export function getDDayLabel(startDate, endDate) {
  const start = toEpochDay(startDate);
  if (start == null) return null;
  const end = toEpochDay(endDate) ?? start;
  const today = todayEpochDay();

  if (today > end) return "TRIP ENDED";
  if (today >= start) return "D-DAY";
  return `D-${start - today}`;
}

/** "08.30 SAT" -> { day: "08.30", weekday: "SAT" }, for UI that needs the
 * two parts separately (date tab pills). */
export function getDateParts(dateStr) {
  const label = formatDateLabel(dateStr);
  if (!label) return { day: "", weekday: "" };
  const [day, weekday] = label.split(" ");
  return { day, weekday };
}

/** Every "YYYY-MM-DD" date from startDate to endDate, inclusive. */
export function getTripDateRange(startDate, endDate) {
  const start = toEpochDay(startDate);
  const end = toEpochDay(endDate);
  if (start == null || end == null || end < start) return [];

  const dates = [];
  for (let day = start; day <= end; day += 1) {
    const d = new Date(day * 86400000);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${dd}`);
  }
  return dates;
}

/** Which trip date Home's "Today's Plan" should show: today if it falls
 * within the trip, otherwise the first day of the trip. Returns null when
 * there's no trip (empty date range) to fall back to. */
export function getTodayScheduleDate(startDate, endDate) {
  const dateRange = getTripDateRange(startDate, endDate);
  if (dateRange.length === 0) return null;
  const today = todayISODate();
  return dateRange.includes(today) ? today : dateRange[0];
}

/** Returns { field, message } for the first failing rule, or
 * { field: null, message: null } when the form is valid. */
export function validateTripForm({ name, destination, startDate, endDate }) {
  if (!name.trim()) return { field: "name", message: "여행 이름을 입력해주세요." };
  if (!destination.trim()) return { field: "destination", message: "여행지를 입력해주세요." };
  if (!startDate || !endDate) return { field: "date", message: "여행 날짜를 선택해주세요." };
  if (endDate < startDate) return { field: "date", message: "종료일은 시작일 이후여야 해요." };
  return { field: null, message: null };
}
