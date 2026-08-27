export const EXPENSE_CATEGORIES = [
  { value: "flight", label: "항공", icon: "✈️" },
  { value: "stay", label: "숙박", icon: "🏨" },
  { value: "food", label: "식비", icon: "🍴" },
  { value: "transport", label: "교통", icon: "🚗" },
  { value: "tour", label: "관광", icon: "🎫" },
  { value: "shopping", label: "쇼핑", icon: "🛍" },
  { value: "other", label: "기타", icon: "📦" },
];

const DEFAULT_CATEGORY = EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];

/** Looks up a category's label/icon by its stored value, falling back to
 * "기타" for anything unrecognized (e.g. data from an older/edited save). */
export function getExpenseCategoryInfo(value) {
  return EXPENSE_CATEGORIES.find((category) => category.value === value) || DEFAULT_CATEGORY;
}

export function addExpense(items, expense) {
  return [expense, ...items];
}

export function updateExpense(items, id, updates) {
  return items.map((item) => (item.id === id ? { ...item, ...updates } : item));
}

export function removeExpense(items, id) {
  return items.filter((item) => item.id !== id);
}

/** One entry per category that actually has spending, largest first —
 * used by the trip summary's "카테고리별 금액" breakdown. */
export function groupExpensesByCategory(items) {
  return EXPENSE_CATEGORIES.map((category) => ({
    ...category,
    total: items.filter((item) => item.category === category.value).reduce((sum, item) => sum + item.amount, 0),
  }))
    .filter((group) => group.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** Returns { field, message } for the first failing rule, or
 * { field: null, message: null } when the form is valid. */
export function validateExpenseForm({ title, amount }) {
  if (!title.trim()) return { field: "title", message: "항목을 입력해주세요." };
  const numericAmount = Number(amount);
  if (!amount || Number.isNaN(numericAmount)) return { field: "amount", message: "금액을 입력해주세요." };
  if (numericAmount <= 0) return { field: "amount", message: "금액은 0보다 커야 해요." };
  return { field: null, message: null };
}
