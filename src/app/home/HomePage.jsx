import TripHero from "../../components/home/TripHero";
import TripInfoCard from "../../components/home/TripInfoCard";
import TodayPlan from "../../components/home/TodayPlan";
import FloatingAddButton from "../../components/common/FloatingAddButton";

function HomePage({
  tripInfo,
  itineraryDays,
  placesList,
  budget,
  onAddPlace,
  onOpenSummary,
  onCreateTrip,
  onShare,
  onGoToItinerary,
}) {
  return (
    <div className="page-home container">
      <div className="home-top">
        <TripHero tripInfo={tripInfo} />
        <TripInfoCard
          tripInfo={tripInfo}
          placesCount={placesList.length}
          budget={budget}
          onViewSummary={onOpenSummary}
          onCreateTrip={onCreateTrip}
          onShare={onShare}
        />
      </div>

      <TodayPlan
        tripInfo={tripInfo}
        itineraryDays={itineraryDays}
        placesList={placesList}
        onAddSchedule={onGoToItinerary}
      />

      <FloatingAddButton onClick={onAddPlace} />
    </div>
  );
}

export default HomePage;
