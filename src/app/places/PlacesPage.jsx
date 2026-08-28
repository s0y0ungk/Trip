import { useMemo, useState } from "react";
import Icon from "../../components/common/Icon";
import CategoryTabs from "../../components/places/CategoryTabs";
import PlaceCard from "../../components/places/PlaceCard";
import PlaceImportForm from "../../components/places/PlaceImportForm";
import PlaceImportLoading from "../../components/places/PlaceImportLoading";
import PlacePreview from "../../components/places/PlacePreview";
import TripMap from "../../components/map/TripMap";
import AddPlaceToScheduleModal from "../../components/itinerary/AddPlaceToScheduleModal";
import { placeCategories } from "../../data/mockData";
import { importPlaceFromUrl } from "../../services/placeImporter";
import { usePlaceGeocoding } from "../../hooks/usePlaceGeocoding";
import { placeCategoryToScheduleCategory } from "../../utils/schedule";

function isLikelyUrl(value) {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function PlacesPage({ tripInfo, placesList, onAddPlace, onUpdatePlace, onDeletePlace, onAddSchedule, onBack }) {
  const [category, setCategory] = useState("전체");
  const [keyword, setKeyword] = useState("");
  const [viewMode, setViewMode] = useState("list"); // list | map

  const [importUrl, setImportUrl] = useState("");
  const [importStatus, setImportStatus] = useState("idle"); // idle | loading | preview | error
  const [importError, setImportError] = useState("");
  const [previewData, setPreviewData] = useState(null);

  const [scheduleTargetPlace, setScheduleTargetPlace] = useState(null);

  usePlaceGeocoding(viewMode === "map" ? placesList : [], tripInfo.destination, onUpdatePlace);

  const filteredPlaces = useMemo(() => {
    return placesList.filter((place) => {
      const matchesCategory = category === "전체" || place.category === category;
      const matchesKeyword = place.name.includes(keyword.trim());
      return matchesCategory && matchesKeyword;
    });
  }, [placesList, category, keyword]);

  const handleImportSubmit = async (url) => {
    if (!isLikelyUrl(url)) {
      setImportStatus("error");
      setImportError("올바른 링크를 입력해주세요.");
      return;
    }

    setImportStatus("loading");
    setImportError("");
    try {
      const data = await importPlaceFromUrl(url.trim());
      setPreviewData(data);
      setImportStatus("preview");
    } catch (err) {
      setImportStatus("error");
      setImportError(err.message || "장소 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.");
    }
  };

  const handlePreviewCancel = () => {
    setImportStatus("idle");
    setPreviewData(null);
  };

  const handlePreviewConfirm = (finalData) => {
    const newPlace = {
      id: `imported-${Date.now()}`,
      name: finalData.name,
      image: finalData.image,
      address: finalData.address,
      category: finalData.category,
      description: finalData.description,
      url: finalData.url,
      latitude: typeof finalData.latitude === "number" ? finalData.latitude : null,
      longitude: typeof finalData.longitude === "number" ? finalData.longitude : null,
      createdAt: new Date().toISOString(),
    };
    onAddPlace(newPlace);
    setImportStatus("idle");
    setPreviewData(null);
    setImportUrl("");
  };

  const handleAddToScheduleConfirm = (date) => {
    if (!scheduleTargetPlace) return;
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    onAddSchedule(date, {
      id: `schedule-${Date.now()}`,
      time,
      title: scheduleTargetPlace.name,
      description: "",
      category: placeCategoryToScheduleCategory(scheduleTargetPlace.category),
      placeId: scheduleTargetPlace.id,
    });
    setScheduleTargetPlace(null);
  };

  return (
    <div className="page-places container">
      <div className="places-header">
        <button type="button" className="icon-btn places-back" aria-label="이전으로" onClick={onBack}>
          <Icon name="back" size={20} />
        </button>
        <h1 className="page-title">장소 추가</h1>
      </div>

      <PlaceImportForm
        value={importUrl}
        onChange={setImportUrl}
        onSubmit={handleImportSubmit}
        loading={importStatus === "loading"}
        error={importStatus === "error" ? importError : ""}
      />

      {importStatus === "loading" && <PlaceImportLoading />}

      {importStatus === "preview" && previewData && (
        <PlacePreview data={previewData} onCancel={handlePreviewCancel} onConfirm={handlePreviewConfirm} />
      )}

      <label className="search-box">
        <Icon name="search" size={18} />
        <input
          type="text"
          placeholder="장소를 검색해주세요"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
      </label>

      <div className="places-view-toggle" role="tablist" aria-label="보기 방식 선택">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "list"}
          className={`chip${viewMode === "list" ? " is-active" : ""}`}
          onClick={() => setViewMode("list")}
        >
          목록
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "map"}
          className={`chip${viewMode === "map" ? " is-active" : ""}`}
          onClick={() => setViewMode("map")}
        >
          🗺️ 지도
        </button>
      </div>

      <CategoryTabs categories={placeCategories} active={category} onSelect={setCategory} />

      {viewMode === "list" ? (
        <>
          <div className="place-list">
            {filteredPlaces.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                onDelete={onDeletePlace}
                onAddToItinerary={setScheduleTargetPlace}
              />
            ))}
          </div>

          {filteredPlaces.length === 0 && (
            <p className="text-secondary text-sm">
              {placesList.length === 0
                ? "아직 추가한 장소가 없어요. 링크를 붙여넣어 첫 장소를 추가해보세요."
                : "검색 결과가 없어요."}
            </p>
          )}
        </>
      ) : (
        <TripMap places={filteredPlaces} />
      )}

      <AddPlaceToScheduleModal
        open={Boolean(scheduleTargetPlace)}
        place={scheduleTargetPlace}
        tripInfo={tripInfo}
        onClose={() => setScheduleTargetPlace(null)}
        onConfirm={handleAddToScheduleConfirm}
      />
    </div>
  );
}

export default PlacesPage;
