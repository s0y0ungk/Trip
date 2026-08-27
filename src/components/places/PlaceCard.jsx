import Icon from "../common/Icon";

function PlaceCard({ place }) {
  const description = place.description ?? place.desc ?? "";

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
          <span className="place-card-category">{place.category}</span>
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
          <button type="button" className="place-add-btn" aria-label={`${place.name} 일정에 추가`}>
            <Icon name="plus" size={16} strokeWidth={2} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default PlaceCard;
