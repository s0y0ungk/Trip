export const tripInfo = {
  name: "",
  destination: "",
  startDate: "",
  endDate: "",
};

export const itineraryDays = [];

export const placeCategories = ["전체", "맛집", "카페", "관광", "숙소", "쇼핑"];

export const places = [];

export const expenseItems = [];

export const checklistItems = [];

export function formatWon(amount) {
  return `₩${amount.toLocaleString("ko-KR")}`;
}

/** expenseItems is now mutable app state (persisted to localStorage), so
 * the total has to be recomputed from whatever list is currently in state
 * rather than baked in once from the mock array at module load. */
export function calcTotalExpense(items) {
  return items.reduce((sum, item) => sum + item.amount, 0);
}
