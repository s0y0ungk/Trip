import Icon from "../common/Icon";

function PlaceImportForm({ value, onChange, onSubmit, loading, error }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    if (loading) return;
    onSubmit(value);
  };

  return (
    <section className="place-import card card-pad">
      <p className="place-import-subtitle">링크 하나로 여행 장소를 추가해보세요.</p>

      <form className="place-import-row" onSubmit={handleSubmit} noValidate>
        <label className="field-box" htmlFor="place-import-url">
          <span className="field-box-label">장소 링크를 붙여넣어 주세요</span>
          <input
            id="place-import-url"
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="https://"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={loading}
          />
        </label>

        <button type="submit" className="btn btn-primary place-import-submit" disabled={loading || !value.trim()}>
          {loading ? "불러오는 중..." : "장소 불러오기"}
        </button>
      </form>

      {error && (
        <p className="place-import-error">
          <Icon name="alert" size={14} />
          {error}
        </p>
      )}

      <p className="place-import-hint">네이버 지도, 카카오맵, Google Maps 등의 장소 링크를 사용할 수 있어요.</p>
    </section>
  );
}

export default PlaceImportForm;
