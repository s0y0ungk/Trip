export const SCHEDULE_CATEGORIES = [
  { value: "travel", label: "교통", icon: "✈️" },
  { value: "food", label: "식사", icon: "🍴" },
  { value: "cafe", label: "카페", icon: "☕" },
  { value: "tour", label: "관광", icon: "📍" },
  { value: "stay", label: "숙소", icon: "🏨" },
  { value: "shopping", label: "쇼핑", icon: "🛍" },
  { value: "other", label: "기타", icon: "📌" },
];

const DEFAULT_CATEGORY = SCHEDULE_CATEGORIES[SCHEDULE_CATEGORIES.length - 1];

/** Looks up a category's label/icon by its stored value, falling back to
 * "기타" for anything unrecognized (e.g. data from an older/edited save). */
export function getCategoryInfo(value) {
  return SCHEDULE_CATEGORIES.find((category) => category.value === value) || DEFAULT_CATEGORY;
}

const PLACE_TO_SCHEDULE_CATEGORY = {
  맛집: "food",
  카페: "cafe",
  관광: "tour",
  숙소: "stay",
  쇼핑: "shopping",
};

/** Maps a place's category (맛집/카페/관광/숙소/쇼핑/기타) to the matching
 * schedule category value, used when adding a place to the itinerary. */
export function placeCategoryToScheduleCategory(placeCategory) {
  return PLACE_TO_SCHEDULE_CATEGORY[placeCategory] || "other";
}

/** Ascending by "HH:MM" time; items missing a time sort first. */
export function sortItemsByTime(items) {
  return [...items].sort((a, b) => (a.time || "").localeCompare(b.time || ""));
}

function findDayIndex(itineraryDays, date) {
  return itineraryDays.findIndex((day) => day.date === date);
}

/** Appends a schedule item to the given date, creating that day's entry if
 * this is the first item on it. Returns a new itineraryDays array. */
export function addScheduleItem(itineraryDays, date, item) {
  const index = findDayIndex(itineraryDays, date);
  if (index === -1) {
    return [...itineraryDays, { id: `day-${date}`, date, items: [item] }];
  }
  return itineraryDays.map((day, i) => (i === index ? { ...day, items: [...day.items, item] } : day));
}

/** Replaces one item's fields (by id) within the given date's day, leaving
 * every other day untouched. */
export function updateScheduleItem(itineraryDays, date, itemId, updates) {
  return itineraryDays.map((day) =>
    day.date === date
      ? { ...day, items: day.items.map((item) => (item.id === itemId ? { ...item, ...updates } : item)) }
      : day
  );
}

/** Removes one item (by id) from the given date's day. */
export function removeScheduleItem(itineraryDays, date, itemId) {
  return itineraryDays.map((day) =>
    day.date === date ? { ...day, items: day.items.filter((item) => item.id !== itemId) } : day
  );
}

/** Returns { field, message } for the first failing rule, or
 * { field: null, message: null } when the form is valid. */
export function validateScheduleForm({ title, time }) {
  if (!title.trim()) return { field: "title", message: "일정 제목을 입력해주세요." };
  if (!time) return { field: "time", message: "시간을 입력해주세요." };
  return { field: null, message: null };
}
