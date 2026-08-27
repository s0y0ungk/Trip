import { useState } from "react";
import Icon from "../common/Icon";

function PlacePreview({ data, onCancel, onConfirm }) {
  const [name, setName] = useState(data.name || "");

  const canConfirm = name.trim().length > 0;

  const handleConfirm = () => {
    if (!canConfirm) return;
    onConfirm({ ...data, name: name.trim() });
  };

  return (
    <section className="place-preview card">
      <div className="place-preview-media">
        {data.image ? (
          <img src={data.image} alt="" />
        ) : (
          <div className="place-preview-placeholder" aria-hidden="true">
            <Icon name="image" size={28} />
          </div>
        )}
      </div>

      <div className="place-preview-body">
        {data.name ? (
          <h3 className="place-preview-name">{data.name}</h3>
        ) : (
          <label className="place-preview-name-field">
            <span className="text-xs text-secondary">장소 이름을 확인해주세요</span>
            <input
              type="text"
              placeholder="장소 이름을 입력해주세요"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        )}

        <div className="place-preview-meta">
          <span className="chip is-active">{data.category || "기타"}</span>
          {data.address && (
            <span className="place-preview-address">
              <Icon name="mapPin" size={14} />
              {data.address}
            </span>
          )}
        </div>

        {data.description && <p className="place-preview-desc">&ldquo;{data.description}&rdquo;</p>}

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            취소
          </button>
          <button type="button" className="btn btn-point" onClick={handleConfirm} disabled={!canConfirm}>
            장소 추가
          </button>
        </div>
      </div>
    </section>
  );
}

export default PlacePreview;
