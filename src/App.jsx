import { useEffect, useState } from "react";
import Header from "./components/common/Header";
import NavBar from "./components/common/NavBar";
import TripSummaryModal from "./components/common/TripSummaryModal";
import CreateTripModal from "./components/common/CreateTripModal";
import ShareModal from "./components/common/ShareModal";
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
  checklistItems as defaultChecklistItems,
  calcTotalExpense,
} from "./data/mockData";
import { buildTripSummary } from "./utils/tripSummary";
import { loadTripState, saveTripState } from "./utils/storage";
import { addScheduleItem, updateScheduleItem, removeScheduleItem } from "./utils/schedule";
import { addExpense as addExpenseToList, updateExpense as updateExpenseInList, removeExpense as removeExpenseFromList } from "./utils/expenses";
import { isSupabaseConfigured } from "./services/supabaseClient";
import {
  fetchTripData,
  createTrip,
  updateTrip,
  insertPlace,
  updatePlace as updatePlaceRemote,
  deletePlace as deletePlaceRemote,
  insertExpense,
  updateExpense as updateExpenseRemote,
  deleteExpense as deleteExpenseRemote,
  insertSchedule,
  updateSchedule as updateScheduleRemote,
  deleteSchedule as deleteScheduleRemote,
  insertChecklistItem,
  updateChecklistItem as updateChecklistItemRemote,
  deleteChecklistItem as deleteChecklistItemRemote,
} from "./services/tripRepository";

const NAV_PAGES = ["home", "itinerary", "expenses", "checklist"];

const DEFAULT_TRIP_STATE = {
  tripInfo: defaultTripInfo,
  itineraryDays: defaultItineraryDays,
  placesList: defaultPlaces,
  expenseItems: defaultExpenseItems,
  checklistItems: defaultChecklistItems,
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
  const [checklistItems, setChecklistItems] = useState(initialTripState.checklistItems);

  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isCreateTripOpen, setIsCreateTripOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  useEffect(() => {
    saveTripState({ tripInfo, itineraryDays, placesList, expenseItems, checklistItems });
  }, [tripInfo, itineraryDays, placesList, expenseItems, checklistItems]);

  // One-time sync on load: if Supabase is reachable, it becomes the source
  // of truth and replaces whatever localStorage seeded state started with.
  // A failed/unreachable fetch resolves to null and changes nothing, so the
  // app just keeps running off localStorage — no loading state, no visible
  // difference either way.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    fetchTripData().then((result) => {
      if (!result) return;
      setTripInfo(result.tripInfo ?? DEFAULT_TRIP_STATE.tripInfo);
      setItineraryDays(result.itineraryDays);
      setPlacesList(result.placesList);
      setExpenseItems(result.expenseItems);
      setChecklistItems(result.checklistItems);
    });
  }, []);

  const navigate = (nextPage) => {
    if (NAV_PAGES.includes(nextPage)) {
      setPreviousNavPage(nextPage);
    }
    setPage(nextPage);
  };

  const addPlace = (place) => {
    setPlacesList((prev) => [place, ...prev]);
    if (!tripInfo.id) return;
    insertPlace(tripInfo.id, place).then((saved) => {
      if (!saved) return;
      setPlacesList((prev) => {
        if (!prev.some((existing) => existing.id === place.id)) return prev; // deleted before insert resolved
        return prev.map((existing) => (existing.id === place.id ? { ...saved, createdAt: existing.createdAt } : existing));
      });
      // A schedule item may already reference the temp id — carry the swap
      // through so it doesn't end up pointing at a dead placeId.
      setItineraryDays((prev) =>
        prev.map((day) => ({
          ...day,
          items: day.items.map((item) => (item.placeId === place.id ? { ...item, placeId: saved.id } : item)),
        }))
      );
    });
  };

  const updatePlace = (id, updates) => {
    setPlacesList((prev) => prev.map((place) => (place.id === id ? { ...place, ...updates } : place)));
    updatePlaceRemote(id, updates);
  };

  const deletePlace = (id) => {
    setPlacesList((prev) => prev.filter((place) => place.id !== id));
    deletePlaceRemote(id);
  };

  const addSchedule = (date, item) => {
    setItineraryDays((prev) => addScheduleItem(prev, date, item));
    if (!tripInfo.id) return;
    insertSchedule(tripInfo.id, date, item).then((saved) => {
      if (!saved) return;
      setItineraryDays((prev) =>
        prev.map((day) =>
          day.date === date
            ? { ...day, items: day.items.map((existing) => (existing.id === item.id ? saved : existing)) }
            : day
        )
      );
    });
  };

  const updateSchedule = (date, id, updates) => {
    setItineraryDays((prev) => updateScheduleItem(prev, date, id, updates));
    updateScheduleRemote(id, updates);
  };

  const deleteSchedule = (date, id) => {
    setItineraryDays((prev) => removeScheduleItem(prev, date, id));
    deleteScheduleRemote(id);
  };

  const addExpense = (item) => {
    setExpenseItems((prev) => addExpenseToList(prev, item));
    if (!tripInfo.id) return;
    insertExpense(tripInfo.id, item).then((saved) => {
      if (!saved) return;
      setExpenseItems((prev) => prev.map((existing) => (existing.id === item.id ? saved : existing)));
    });
  };

  const updateExpense = (id, updates) => {
    setExpenseItems((prev) => updateExpenseInList(prev, id, updates));
    updateExpenseRemote(id, updates);
  };

  const deleteExpense = (id) => {
    setExpenseItems((prev) => removeExpenseFromList(prev, id));
    deleteExpenseRemote(id);
  };

  const addChecklistItem = (title) => {
    const item = { id: `checklist-${Date.now()}`, title, checked: false };
    setChecklistItems((prev) => [...prev, item]);
    if (!tripInfo.id) return;
    insertChecklistItem(tripInfo.id, item).then((saved) => {
      if (!saved) return;
      setChecklistItems((prev) => prev.map((existing) => (existing.id === item.id ? saved : existing)));
    });
  };

  const toggleChecklistItem = (id) => {
    let nextChecked = false;
    setChecklistItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        nextChecked = !item.checked;
        return { ...item, checked: nextChecked };
      })
    );
    updateChecklistItemRemote(id, { checked: nextChecked });
  };

  const updateChecklistItemTitle = (id, title) => {
    setChecklistItems((prev) => prev.map((item) => (item.id === id ? { ...item, title } : item)));
    updateChecklistItemRemote(id, { title });
  };

  const deleteChecklistItem = (id) => {
    setChecklistItems((prev) => prev.filter((item) => item.id !== id));
    deleteChecklistItemRemote(id);
  };

  const handleCreateTrip = (formValues) => {
    // Only tripInfo changes here — places/itinerary/expenses/checklist stay
    // exactly as they were, whether this is a first-time create or an edit
    // of an existing trip's name/destination/dates.
    setIsCreateTripOpen(false);

    if (tripInfo.id) {
      setTripInfo((prev) => ({ ...prev, ...formValues }));
      updateTrip(tripInfo.id, formValues);
      return;
    }

    setTripInfo(formValues);
    createTrip(formValues).then((saved) => {
      if (saved) setTripInfo(saved);
    });
  };

  const renderPage = () => {
    switch (page) {
      case "itinerary":
        return (
          <ItineraryPage
            tripInfo={tripInfo}
            itineraryDays={itineraryDays}
            onAddSchedule={addSchedule}
            onUpdateSchedule={updateSchedule}
            onDeleteSchedule={deleteSchedule}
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
            onDeletePlace={deletePlace}
            onAddSchedule={addSchedule}
            onBack={() => navigate(previousNavPage)}
          />
        );
      case "expenses":
        return (
          <ExpensesPage
            expenseItems={expenseItems}
            onAddExpense={addExpense}
            onUpdateExpense={updateExpense}
            onDeleteExpense={deleteExpense}
          />
        );
      case "checklist":
        return (
          <ChecklistPage
            checklistItems={checklistItems}
            onAddItem={addChecklistItem}
            onToggleItem={toggleChecklistItem}
            onUpdateItemTitle={updateChecklistItemTitle}
            onDeleteItem={deleteChecklistItem}
          />
        );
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
            onShare={() => setIsShareOpen(true)}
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
        summary={buildTripSummary({ tripInfo, itineraryDays, placesList, expenseItems, checklistItems })}
      />
      <CreateTripModal
        open={isCreateTripOpen}
        onClose={() => setIsCreateTripOpen(false)}
        onSubmit={handleCreateTrip}
        tripInfo={tripInfo}
      />
      <ShareModal open={isShareOpen} onClose={() => setIsShareOpen(false)} tripId={tripInfo.id} />
    </div>
  );
}

export default App;
