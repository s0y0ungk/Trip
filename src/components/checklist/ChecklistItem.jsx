import { useState } from "react";
import Icon from "../common/Icon";
import ItemMenu from "../common/ItemMenu";

function ChecklistItem({ item, onToggle, onUpdateTitle, onDelete, readOnly = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(item.title);

  const startEdit = () => {
    setDraftTitle(item.title);
    setIsEditing(true);
  };

  const commitEdit = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== item.title) onUpdateTitle(item.id, trimmed);
    setIsEditing(false);
  };

  if (readOnly) {
    return (
      <div className={`checklist-item card${item.checked ? " is-checked" : ""}`}>
        <span className={`checklist-check${item.checked ? " is-checked" : ""}`} aria-hidden="true">
          {item.checked && <Icon name="check" size={14} strokeWidth={2.4} />}
        </span>
        <span className="checklist-label-btn">
          <span className="checklist-label">{item.title}</span>
        </span>
      </div>
    );
  }

  return (
    <div className={`checklist-item card card-hover${item.checked ? " is-checked" : ""}`}>
      <button
        type="button"
        className="checklist-check-btn"
        aria-pressed={item.checked}
        aria-label={`${item.title} 완료 처리`}
        onClick={() => onToggle(item.id)}
      >
        <span className={`checklist-check${item.checked ? " is-checked" : ""}`}>
          {item.checked && <Icon name="check" size={14} strokeWidth={2.4} />}
        </span>
      </button>

      {isEditing ? (
        <input
          type="text"
          className="checklist-edit-input"
          value={draftTitle}
          autoFocus
          onChange={(event) => setDraftTitle(event.target.value)}
          onBlur={commitEdit}
          onKeyDown={(event) => {
            if (event.key === "Enter") commitEdit();
            if (event.key === "Escape") setIsEditing(false);
          }}
        />
      ) : (
        <button type="button" className="checklist-label-btn" onClick={() => onToggle(item.id)}>
          <span className="checklist-label">{item.title}</span>
        </button>
      )}

      <ItemMenu label={item.title} confirmText="이 준비물을 삭제할까요?" onEdit={startEdit} onDelete={() => onDelete(item.id)} />
    </div>
  );
}

export default ChecklistItem;
