import Icon from "../common/Icon";

function PlaceImportLoading() {
  return (
    <div className="place-import-loading card card-pad" role="status" aria-live="polite">
      <span className="place-import-loading-icon">
        <Icon name="plane" size={20} />
      </span>
      <span>장소 정보를 불러오는 중...</span>
    </div>
  );
}

export default PlaceImportLoading;
