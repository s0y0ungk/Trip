import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";

/** Small "..." popover used by schedule/expense cards — offers 편집/삭제,
 * with delete asking for inline confirmation before calling onDelete. */
function ItemMenu({ label, confirmText = "삭제할까요?", onEdit, onDelete }) {
  const [mode, setMode] = useState("closed"); // closed | menu | confirm
  const containerRef = useRef(null);

  useEffect(() => {
    if (mode === "closed") return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setMode("closed");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mode]);

  return (
    <div className="schedule-menu" ref={containerRef}>
      <button
        type="button"
        className="icon-btn"
        aria-label={`${label} 더보기`}
        aria-expanded={mode !== "closed"}
        onClick={() => setMode((prev) => (prev === "closed" ? "menu" : "closed"))}
      >
        <Icon name="more" size={16} />
      </button>

      {mode === "menu" && (
        <div className="schedule-menu-popover">
          <button
            type="button"
            className="schedule-menu-item"
            onClick={() => {
              setMode("closed");
              onEdit();
            }}
          >
            편집
          </button>
          <button type="button" className="schedule-menu-item is-danger" onClick={() => setMode("confirm")}>
            삭제
          </button>
        </div>
      )}

      {mode === "confirm" && (
        <div className="schedule-menu-popover schedule-menu-confirm">
          <p className="schedule-menu-confirm-text">{confirmText}</p>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setMode("closed")}>
              취소
            </button>
            <button
              type="button"
              className="btn schedule-menu-delete-btn"
              onClick={() => {
                setMode("closed");
                onDelete();
              }}
            >
              삭제
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ItemMenu;
