import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { validateTripForm } from "../../utils/trip";

const EMPTY_FORM = { name: "", destination: "", startDate: "", endDate: "" };

function toFormValues(tripInfo) {
  return {
    name: tripInfo?.name || "",
    destination: tripInfo?.destination || "",
    startDate: tripInfo?.startDate || "",
    endDate: tripInfo?.endDate || "",
  };
}

function CreateTripModal({ open, onClose, onSubmit, tripInfo }) {
  const nameInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);

  // Re-seed the form from the current trip (blank for "create", filled in
  // for "edit") each time the modal opens — done synchronously during
  // render, matching the reset pattern already used in TripSummaryModal.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(toFormValues(tripInfo));
      setError(null);
    }
  }

  useEffect(() => {
    if (!open) return undefined;

    nameInputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const updateField = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const canSubmit = form.name.trim() && form.destination.trim() && form.startDate && form.endDate;

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateTripForm(form);
    if (result.field) {
      setError(result);
      return;
    }
    onSubmit({ ...form, name: form.name.trim(), destination: form.destination.trim() });
  };

  return (
    <div className={`modal-overlay${open ? " is-open" : ""}`} onClick={onClose} aria-hidden={!open}>
      <div
        className="modal-sheet card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-trip-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="modal-handle" aria-hidden="true" />

        <div className="modal-header">
          <h2 id="create-trip-title" className="modal-title">
            새로운 여행 <Icon name="plane" size={16} />
          </h2>
          <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <form className="create-trip-form" onSubmit={handleSubmit} noValidate>
          <label className={`field-box${error?.field === "name" ? " has-error" : ""}`}>
            <span className="field-box-label">여행 이름</span>
            <input
              ref={nameInputRef}
              type="text"
              placeholder="예: 제주도 여행"
              value={form.name}
              onChange={updateField("name")}
            />
          </label>

          <label className={`field-box${error?.field === "destination" ? " has-error" : ""}`}>
            <span className="field-box-label">여행지</span>
            <input
              type="text"
              placeholder="예: 제주도"
              value={form.destination}
              onChange={updateField("destination")}
            />
          </label>

          <div className="field-row">
            <label className={`field-box${error?.field === "date" ? " has-error" : ""}`}>
              <span className="field-box-label">여행 시작일</span>
              <input type="date" value={form.startDate} onChange={updateField("startDate")} />
            </label>
            <label className={`field-box${error?.field === "date" ? " has-error" : ""}`}>
              <span className="field-box-label">여행 종료일</span>
              <input
                type="date"
                value={form.endDate}
                min={form.startDate || undefined}
                onChange={updateField("endDate")}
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
              여행 만들기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateTripModal;
