import Icon from "../common/Icon";

function ChecklistItem({ item, checked, onToggle }) {
  return (
    <button
      type="button"
      className={`checklist-item card card-hover${checked ? " is-checked" : ""}`}
      aria-pressed={checked}
      onClick={() => onToggle(item.id)}
    >
      <span className={`checklist-check${checked ? " is-checked" : ""}`}>
        {checked && <Icon name="check" size={14} strokeWidth={2.4} />}
      </span>
      <span className="checklist-label">{item.label}</span>
    </button>
  );
}

export default ChecklistItem;
