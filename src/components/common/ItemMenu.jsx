import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";

/** Small "..." popover used by schedule/expense/place/checklist cards —
 * offers 편집/삭제. By default, 삭제 opens an inline confirm inside this same
 * floating popover before calling onDelete. Pass onRequestDelete instead
 * of relying on that popover confirm when the caller wants to render its
 * own confirm UI elsewhere (e.g. anchored to a narrower parent card where
 * a floating popover would overflow) — 삭제 then just closes the menu and
 * calls onRequestDelete(), and onDelete/confirmText are ignored. */
function ItemMenu({ label, confirmText = "삭제할까요?", onEdit, onDelete, onRequestDelete }) {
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
    <div className="item-menu" ref={containerRef}>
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
        <div className="item-menu-popover">
          {onEdit && (
            <button
              type="button"
              className="item-menu-item"
              onClick={() => {
                setMode("closed");
                onEdit();
              }}
            >
              편집
            </button>
          )}
          <button
            type="button"
            className="item-menu-item is-danger"
            onClick={() => {
              if (onRequestDelete) {
                setMode("closed");
                onRequestDelete();
              } else {
                setMode("confirm");
              }
            }}
          >
            삭제
          </button>
        </div>
      )}

      {mode === "confirm" && !onRequestDelete && (
        <div className="item-menu-popover item-menu-confirm">
          <p className="item-menu-confirm-text">{confirmText}</p>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setMode("closed")}>
              취소
            </button>
            <button
              type="button"
              className="btn item-menu-delete-btn"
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
