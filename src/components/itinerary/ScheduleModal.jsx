import { useEffect, useRef, useState } from "react";
import Icon from "../common/Icon";
import { SCHEDULE_CATEGORIES, validateScheduleForm } from "../../utils/schedule";

const EMPTY_FORM = {
  time: "",
  title: "",
  description: "",
  category: "other",
  placeId: "",
  prepText: "",
  expenseTitle: "",
  expenseAmount: "",
};

function formatAmount(digits) {
  return digits ? Number(digits).toLocaleString("ko-KR") : "";
}

// Pre-fills 준비물/경비 from whatever checklist_items/expenses are already
// linked to this schedule (schedule_id) — so re-opening "edit" shows exactly
// what's currently saved, and re-submitting reconciles against that instead
// of blindly re-inserting it.
function toFormValues(item, checklistItems = [], expenseItems = []) {
  if (!item) return EMPTY_FORM;
  const linkedPrepTitles = checklistItems.filter((c) => c.scheduleId === item.id).map((c) => c.title);
  const linkedExpense = expenseItems.find((e) => e.scheduleId === item.id) || null;
  return {
    time: item.time || "",
    title: item.title || "",
    description: item.description || "",
    category: item.category || "other",
    placeId: item.placeId || "",
    prepText: linkedPrepTitles.join("\n"),
    expenseTitle: linkedExpense?.title || "",
    expenseAmount: linkedExpense ? String(linkedExpense.amount) : "",
  };
}

function ScheduleModal({ open, onClose, onSubmit, initialValues, placesList, checklistItems = [], expenseItems = [] }) {
  const titleInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [expenseAmountDisplay, setExpenseAmountDisplay] = useState("");
  const [error, setError] = useState(null);
  const isEditing = Boolean(initialValues);

  // Re-seed the form each time the modal opens — blank for "add", filled in
  // for "edit" — done synchronously during render, matching the reset
  // pattern already used by TripSummaryModal/CreateTripModal.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const values = toFormValues(initialValues, checklistItems, expenseItems);
      setForm(values);
      setExpenseAmountDisplay(formatAmount(values.expenseAmount));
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

  const handleExpenseAmountChange = (event) => {
    const digits = event.target.value.replace(/[^0-9]/g, "");
    setExpenseAmountDisplay(formatAmount(digits));
    setForm((prev) => ({ ...prev, expenseAmount: digits }));
  };

  const canSubmit = form.title.trim() && form.time;

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateScheduleForm(form);
    if (result.field) {
      setError(result);
      return;
    }

    const expenseTitle = form.expenseTitle.trim();
    const expenseAmount = Number(form.expenseAmount);
    if (expenseTitle && !(expenseAmount > 0)) {
      setError({ field: "expenseAmount", message: "경비 금액을 올바르게 입력해주세요." });
      return;
    }
    if (!expenseTitle && form.expenseAmount) {
      setError({ field: "expenseTitle", message: "경비 내용을 입력해주세요." });
      return;
    }

    const prepTitles = form.prepText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const expenseDraft = expenseTitle && expenseAmount > 0 ? { title: expenseTitle, amount: expenseAmount } : null;

    onSubmit({
      time: form.time,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      placeId: form.placeId || null,
      prepTitles,
      expenseDraft,
    });
  };

  return (
    <div className={`modal-overlay${open ? " is-open" : ""}`} onClick={onClose} aria-hidden={!open}>
      <div
        className="modal-sheet card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="modal-handle" aria-hidden="true" />

        <div className="modal-header">
          <h2 id="schedule-modal-title" className="modal-title">
            {isEditing ? "일정 수정" : "일정 추가"}
          </h2>
          <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <form className="create-trip-form" onSubmit={handleSubmit} noValidate>
          <div className="field-row">
            <label className={`field-box${error?.field === "time" ? " has-error" : ""}`}>
              <span className="field-box-label">시간</span>
              <input type="time" value={form.time} onChange={updateField("time")} />
            </label>

            <label className={`field-box${error?.field === "title" ? " has-error" : ""}`}>
              <span className="field-box-label">일정 제목</span>
              <input
                ref={titleInputRef}
                type="text"
                placeholder="예: 제주공항 도착"
                value={form.title}
                onChange={updateField("title")}
              />
            </label>
          </div>

          <label className="field-box">
            <span className="field-box-label">설명</span>
            <input
              type="text"
              placeholder="예: 렌터카 픽업"
              value={form.description}
              onChange={updateField("description")}
            />
          </label>

          <div className="field-row">
            <label className="field-box">
              <span className="field-box-label">카테고리</span>
              <select value={form.category} onChange={updateField("category")}>
                {SCHEDULE_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.icon} {category.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-box">
              <span className="field-box-label">장소 (선택사항)</span>
              <select value={form.placeId} onChange={updateField("placeId")}>
                <option value="">선택 안 함</option>
                {placesList.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field-box">
            <span className="field-box-label">준비물 (선택사항)</span>
            <textarea
              placeholder={"예: 선크림\n모자\n보조배터리"}
              value={form.prepText}
              onChange={updateField("prepText")}
              rows={3}
            />
          </label>
          <p className="text-secondary text-xs">여러 개는 줄바꿈으로 구분해주세요. 저장하면 준비물 탭에도 그대로 표시돼요.</p>

          <div className="field-row">
            <label className={`field-box${error?.field === "expenseTitle" ? " has-error" : ""}`}>
              <span className="field-box-label">경비 내용 (선택사항)</span>
              <input
                type="text"
                placeholder="예: 공항 식비"
                value={form.expenseTitle}
                onChange={updateField("expenseTitle")}
              />
            </label>

            <label className={`field-box${error?.field === "expenseAmount" ? " has-error" : ""}`}>
              <span className="field-box-label">경비 금액</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={expenseAmountDisplay}
                onChange={handleExpenseAmountChange}
              />
            </label>
          </div>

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
              {isEditing ? "저장하기" : "일정 추가"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ScheduleModal;
