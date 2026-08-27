import { useState } from "react";

function ChecklistAddForm({ onAdd }) {
  const [value, setValue] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setValue("");
  };

  return (
    <form className="checklist-add-row" onSubmit={handleSubmit} noValidate>
      <label className="field-box checklist-add-field">
        <span className="field-box-label">준비물</span>
        <input
          type="text"
          placeholder="준비물을 입력해주세요"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>

      <button type="submit" className="btn btn-primary checklist-add-btn" disabled={!value.trim()}>
        + 준비물 추가
      </button>
    </form>
  );
}

export default ChecklistAddForm;
