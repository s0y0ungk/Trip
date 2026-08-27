import { useEffect, useRef, useState } from "react";
import Icon from "../common/Icon";
import { EXPENSE_CATEGORIES, validateExpenseForm } from "../../utils/expenses";
import { todayISODate } from "../../utils/trip";

const EMPTY_FORM = { category: "other", title: "", amount: "", date: "", memo: "" };

function toFormValues(item) {
  if (!item) return { ...EMPTY_FORM, date: todayISODate() };
  return {
    category: item.category || "other",
    title: item.title || "",
    amount: item.amount != null ? String(item.amount) : "",
    date: item.date || "",
    memo: item.memo || "",
  };
}

function formatAmount(digits) {
  return digits ? Number(digits).toLocaleString("ko-KR") : "";
}

function ExpenseModal({ open, onClose, onSubmit, initialValues }) {
  const titleInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [amountDisplay, setAmountDisplay] = useState("");
  const [error, setError] = useState(null);
  const isEditing = Boolean(initialValues);

  // Re-seed the form each time the modal opens — blank (defaulting the date
  // to today) for "add", filled in for "edit" — done synchronously during
  // render, matching the reset pattern already used across TRIP's modals.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const values = toFormValues(initialValues);
      setForm(values);
      setAmountDisplay(formatAmount(values.amount));
      setError(null);
    }
  }

  useEffect(() => {
    if (!open) return undefined;

    titleInputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const updateField = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleAmountChange = (event) => {
    const digits = event.target.value.replace(/[^0-9]/g, "");
    setAmountDisplay(formatAmount(digits));
    setForm((prev) => ({ ...prev, amount: digits }));
  };

  const canSubmit = form.title.trim() && Number(form.amount) > 0;

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateExpenseForm(form);
    if (result.field) {
      setError(result);
      return;
    }
    onSubmit({
      category: form.category,
      title: form.title.trim(),
      amount: Number(form.amount),
      date: form.date,
      memo: form.memo.trim(),
    });
  };

  return (
    <div className={`modal-overlay${open ? " is-open" : ""}`} onClick={onClose} aria-hidden={!open}>
      <div
        className="modal-sheet card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="modal-handle" aria-hidden="true" />

        <div className="modal-header">
          <h2 id="expense-modal-title" className="modal-title">
            {isEditing ? "경비 수정" : "경비 추가"}
          </h2>
          <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <form className="create-trip-form" onSubmit={handleSubmit} noValidate>
          <label className="field-box">
            <span className="field-box-label">카테고리</span>
            <select value={form.category} onChange={updateField("category")}>
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.icon} {category.label}
                </option>
              ))}
            </select>
          </label>

          <label className={`field-box${error?.field === "title" ? " has-error" : ""}`}>
            <span className="field-box-label">항목</span>
            <input
              ref={titleInputRef}
              type="text"
              placeholder="예: 제주 숙소"
              value={form.title}
              onChange={updateField("title")}
            />
          </label>

          <div className="field-row">
            <label className={`field-box${error?.field === "amount" ? " has-error" : ""}`}>
              <span className="field-box-label">금액</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={amountDisplay}
                onChange={handleAmountChange}
              />
            </label>

            <label className="field-box">
              <span className="field-box-label">날짜</span>
              <input type="date" value={form.date} onChange={updateField("date")} />
            </label>
          </div>

          <label className="field-box">
            <span className="field-box-label">메모 (선택사항)</span>
            <input type="text" placeholder="선택사항" value={form.memo} onChange={updateField("memo")} />
          </label>

          {error && (
            <p className="place-import-error">
              <Icon name="alert" size={14} />
              {error.message}
            </p>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              취소
            </button>
            <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
              {isEditing ? "저장하기" : "추가"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpenseModal;
