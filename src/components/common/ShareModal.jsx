import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { getOrCreateShareLink, deactivateShareLink } from "../../services/tripRepository";

function buildShareUrl(token) {
  return `${window.location.origin}/share/${token}`;
}

/** "여행 공유하기" modal — creates/reuses a read-only share link for the
 * current trip, lets the owner copy it or turn sharing off. Read-only
 * enforcement itself lives entirely server-side (RLS + the get_shared_trip
 * function, see supabase/migrations/0002_trip_shares.sql); this modal only
 * manages the link's lifecycle. */
function ShareModal({ open, onClose, tripId }) {
  const closeButtonRef = useRef(null);
  const [status, setStatus] = useState("idle"); // idle | loading | active | off | error
  const [shareUrl, setShareUrl] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const loadLink = () => {
    setStatus("loading");
    setCopyMessage("");
    getOrCreateShareLink(tripId).then((token) => {
      if (!token) {
        setStatus("error");
        return;
      }
      setShareUrl(buildShareUrl(token));
      setStatus("active");
    });
  };

  // Load (or create) the link fresh each time the modal opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && tripId) loadLink();
  }

  useEffect(() => {
    if (!open) return undefined;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        // Fallback for browsers/contexts without the async Clipboard API
        // (older WebViews, some mobile Safari situations over http).
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!copied) throw new Error("execCommand copy failed");
      }
      setCopyMessage("링크가 복사되었어요.");
    } catch {
      setCopyMessage("링크를 복사하지 못했어요.");
    }
  };

  const handleTurnOff = async () => {
    setStatus("loading");
    const ok = await deactivateShareLink(tripId);
    setCopyMessage("");
    setStatus(ok ? "off" : "error");
  };

  return (
    <div className={`modal-overlay${open ? " is-open" : ""}`} onClick={onClose} aria-hidden={!open}>
      <div
        className="modal-sheet card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="modal-handle" aria-hidden="true" />

        <div className="modal-header">
          <h2 id="share-modal-title" className="modal-title">
            여행 공유
          </h2>
          <button
            type="button"
            ref={closeButtonRef}
            className="icon-btn"
            aria-label="닫기"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="share-modal-body">
          <p className="share-modal-subtitle">친구와 이 여행을 공유해보세요 ✈️</p>

          <div className="share-modal-note">
            <span aria-hidden="true">🔒</span>
            <div>
              <strong>읽기 전용 공유</strong>
              <p>친구는 여행 내용을 볼 수 있고 수정할 수 없습니다.</p>
            </div>
          </div>

          {status === "loading" && <p className="text-secondary text-sm">불러오는 중...</p>}

          {status === "active" && (
            <>
              <label className="field-box">
                <span className="field-box-label">공유 링크</span>
                <input type="text" readOnly value={shareUrl} onFocus={(event) => event.target.select()} />
              </label>

              <button type="button" className="btn btn-primary btn-block" onClick={handleCopy}>
                링크 복사
              </button>

              {copyMessage && <p className="share-modal-copy-message">{copyMessage}</p>}

              <p className="share-modal-status">공유 중</p>

              <button type="button" className="btn btn-outline btn-block" onClick={handleTurnOff}>
                공유 끄기
              </button>
            </>
          )}

          {status === "off" && (
            <>
              <p className="share-modal-status">공유가 꺼졌어요. 기존 링크는 더 이상 사용할 수 없어요.</p>
              <button type="button" className="btn btn-primary btn-block" onClick={loadLink}>
                다시 공유하기
              </button>
            </>
          )}

          {status === "error" && (
            <p className="place-import-error">
              <Icon name="alert" size={14} />
              공유 링크를 불러오지 못했어요. 잠시 후 다시 시도해주세요.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default ShareModal;
