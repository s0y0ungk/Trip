import { useEffect, useState } from "react";
import Header from "./components/common/Header";
import NavBar from "./components/common/NavBar";
import TripSummaryModal from "./components/common/TripSummaryModal";
import CreateTripModal from "./components/common/CreateTripModal";
import HomePage from "./app/home/HomePage";
import ItineraryPage from "./app/itinerary/ItineraryPage";
import PlacesPage from "./app/places/PlacesPage";
import ExpensesPage from "./app/expenses/ExpensesPage";
import ChecklistPage from "./app/checklist/ChecklistPage";
import {
  tripInfo as defaultTripInfo,
  itineraryDays as defaultItineraryDays,
  places as defaultPlaces,
  expenseItems as defaultExpenseItems,
  calcTotalExpense,
} from "./data/mockData";
import { buildTripSummary } from "./utils/tripSummary";
import { loadTripState, saveTripState } from "./utils/storage";

const NAV_PAGES = ["home", "itinerary", "expenses", "checklist"];

const DEFAULT_TRIP_STATE = {
  tripInfo: defaultTripInfo,
  itineraryDays: defaultItineraryDays,
  placesList: defaultPlaces,
  expenseItems: defaultExpenseItems,
  checkedIds: [],
};

// Read once per app load — mockData's empty arrays/object are the fallback
// whenever localStorage has nothing (or something invalid) saved yet.
const initialTripState = loadTripState(DEFAULT_TRIP_STATE);

function App() {
  const [page, setPage] = useState("home");
  const [previousNavPage, setPreviousNavPage] = useState("home");

  const [tripInfo, setTripInfo] = useState(initialTripState.tripInfo);
  const [itineraryDays, setItineraryDays] = useState(initialTripState.itineraryDays);
  const [placesList, setPlacesList] = useState(initialTripState.placesList);
  const [expenseItems, setExpenseItems] = useState(initialTripState.expenseItems);
  const [checkedIds, setCheckedIds] = useState(initialTripState.checkedIds);

  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isCreateTripOpen, setIsCreateTripOpen] = useState(false);

  useEffect(() => {
    saveTripState({ tripInfo, itineraryDays, placesList, expenseItems, checkedIds });
  }, [tripInfo, itineraryDays, placesList, expenseItems, checkedIds]);

  const navigate = (nextPage) => {
    if (NAV_PAGES.includes(nextPage)) {
      setPreviousNavPage(nextPage);
    }
    setPage(nextPage);
  };

  const addPlace = (place) => {
    setPlacesList((prev) => [place, ...prev]);
  };

  const updatePlace = (id, updates) => {
    setPlacesList((prev) => prev.map((place) => (place.id === id ? { ...place, ...updates } : place)));
  };

  const toggleChecklistItem = (id) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((checkedId) => checkedId !== id) : [...prev, id]));
  };

  const handleCreateTrip = (formValues) => {
    // Only tripInfo changes here — places/itinerary/expenses/checklist stay
    // exactly as they were, whether this is a first-time create or an edit
    // of an existing trip's name/destination/dates.
    setTripInfo(formValues);
    setIsCreateTripOpen(false);
  };

  const renderPage = () => {
    switch (page) {
      case "itinerary":
        return (
          <ItineraryPage
            tripInfo={tripInfo}
            itineraryDays={itineraryDays}
            onChangeItineraryDays={setItineraryDays}
            placesList={placesList}
          />
        );
      case "places":
        return (
          <PlacesPage
            tripInfo={tripInfo}
            placesList={placesList}
            onAddPlace={addPlace}
            onUpdatePlace={updatePlace}
            onBack={() => navigate(previousNavPage)}
          />
        );
      case "expenses":
        return <ExpensesPage expenseItems={expenseItems} onChangeExpenseItems={setExpenseItems} />;
      case "checklist":
        return <ChecklistPage checkedIds={checkedIds} onToggleItem={toggleChecklistItem} />;
      case "home":
      default:
        return (
          <HomePage
            tripInfo={tripInfo}
            itineraryDays={itineraryDays}
            placesList={placesList}
            budget={calcTotalExpense(expenseItems)}
            onAddPlace={() => navigate("places")}
            onOpenSummary={() => setIsSummaryOpen(true)}
            onCreateTrip={() => setIsCreateTripOpen(true)}
            onGoToItinerary={() => navigate("itinerary")}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">{renderPage()}</main>
      <NavBar current={NAV_PAGES.includes(page) ? page : previousNavPage} onNavigate={navigate} />
      <TripSummaryModal
        open={isSummaryOpen}
        onClose={() => setIsSummaryOpen(false)}
        summary={buildTripSummary({ tripInfo, itineraryDays, placesList, expenseItems, checkedIds })}
      />
      <CreateTripModal
        open={isCreateTripOpen}
        onClose={() => setIsCreateTripOpen(false)}
        onSubmit={handleCreateTrip}
        tripInfo={tripInfo}
      />
    </div>
  );
}

export default App;
