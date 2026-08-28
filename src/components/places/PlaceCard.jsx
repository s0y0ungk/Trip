import { useState } from "react";
import Icon from "../common/Icon";
import ItemMenu from "../common/ItemMenu";

function PlaceCard({ place, onDelete, onAddToItinerary, readOnly = false }) {
  const description = place.description ?? place.desc ?? "";
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <article className="place-card card card-hover">
      <div className="place-card-thumb" aria-hidden="true">
        {place.image ? (
          <img src={place.image} alt="" className="place-card-image" />
        ) : place.icon ? (
          place.icon
        ) : (
          <Icon name="mapPin" size={26} />
        )}
      </div>
      <div className="place-card-body">
        <div className="place-card-top">
          <h3 className="place-card-name">{place.name}</h3>
          <div className="place-card-top-actions">
            <span className="place-card-category">{place.category}</span>
            {onDelete && <ItemMenu label={place.name} onRequestDelete={() => setConfirmingDelete(true)} />}
          </div>
        </div>
        {description && <p className="place-card-desc">{description}</p>}
        {place.address && <p className="place-card-address">{place.address}</p>}
        <div className="place-card-bottom">
          {place.url ? (
            <a
              className="place-card-link"
              href={place.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              원본 보기 ↗
            </a>
          ) : (
            <span />
          )}
          {!readOnly && (
            <button
              type="button"
              className="place-add-btn"
              aria-label={`${place.name} 일정에 추가`}
              onClick={() => onAddToItinerary?.(place)}
            >
              <Icon name="plus" size={16} strokeWidth={2} />
            </button>
          )}
        </div>

        {confirmingDelete && (
          <div className="place-card-confirm">
            <p className="place-card-confirm-text">이 장소를 삭제할까요?</p>
            <div className="place-card-confirm-actions">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmingDelete(false)}>
                취소
              </button>
              <button
                type="button"
                className="btn place-card-confirm-delete"
                onClick={() => onDelete(place.id)}
              >
                삭제
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default PlaceCard;
