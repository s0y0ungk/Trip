import { useEffect, useRef, useState } from "react";
import Icon from "../common/Icon";
import { SCHEDULE_CATEGORIES, validateScheduleForm } from "../../utils/schedule";

const EMPTY_FORM = { time: "", title: "", description: "", category: "other", placeId: "" };

function toFormValues(item) {
  if (!item) return EMPTY_FORM;
  return {
    time: item.time || "",
    title: item.title || "",
    description: item.description || "",
    category: item.category || "other",
    placeId: item.placeId || "",
  };
}

function ScheduleModal({ open, onClose, onSubmit, initialValues, placesList }) {
  const titleInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const isEditing = Boolean(initialValues);

  // Re-seed the form each time the modal opens — blank for "add", filled in
  // for "edit" — done synchronously during render, matching the reset
  // pattern already used by TripSummaryModal/CreateTripModal.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(toFormValues(initialValues));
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

  const canSubmit = form.title.trim() && form.time;

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateScheduleForm(form);
    if (result.field) {
      setError(result);
      return;
    }
    onSubmit({
      time: form.time,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      placeId: form.placeId || null,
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
