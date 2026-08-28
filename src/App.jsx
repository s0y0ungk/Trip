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

  // Reconciles the 준비물 items linked (via checklist_items.schedule_id) to
  // one schedule against a fresh list of desired titles — matched existing
  // items are left untouched (keeps their checked state, no wasted write),
  // titles with no match are inserted, and linked items with no matching
  // title are deleted. Used by both add and edit so repeated edits never
  // pile up duplicate rows.
  const syncPreparationItems = async (scheduleId, prepTitles) => {
    if (!tripInfo.id) return;
    const remainingExisting = checklistItems.filter((c) => c.scheduleId === scheduleId);
    const toInsertTitles = [];

    for (const title of prepTitles) {
      const matchIndex = remainingExisting.findIndex((c) => c.title === title);
      if (matchIndex !== -1) {
        remainingExisting.splice(matchIndex, 1);
      } else {
        toInsertTitles.push(title);
      }
    }

    for (const stale of remainingExisting) {
      deleteChecklistItem(stale.id);
    }
    for (const title of toInsertTitles) {
      await addChecklistItem(title, scheduleId);
    }
  };

  // Same idea as syncPreparationItems but for the single optional 경비 entry
  // a schedule can carry: update it in place if the content changed, delete
  // it if the user cleared the fields, insert it if it's new.
  const syncScheduleExpense = async (scheduleId, date, expenseDraft) => {
    if (!tripInfo.id) return;
    const existingExpense = expenseItems.find((e) => e.scheduleId === scheduleId);

    if (!expenseDraft) {
      if (existingExpense) deleteExpense(existingExpense.id);
      return;
    }
    if (existingExpense) {
      if (existingExpense.title !== expenseDraft.title || existingExpense.amount !== expenseDraft.amount) {
        updateExpense(existingExpense.id, { title: expenseDraft.title, amount: expenseDraft.amount });
      }
      return;
    }
    const newExpense = {
      id: `expense-${crypto.randomUUID()}`,
      category: "other",
      title: expenseDraft.title,
      amount: expenseDraft.amount,
      date,
      memo: "",
      scheduleId,
    };
    await addExpense(newExpense);
  };

  // extras is { prepTitles?: string[], expenseDraft?: {title, amount}|null }
  // — both optional so every existing caller (itinerary's own "+" add, the
  // places page's "장소 -> 일정 추가" button) keeps working unchanged.
  const addSchedule = async (date, item, extras = {}) => {
    const { prepTitles = [], expenseDraft = null } = extras;
    setItineraryDays((prev) => addScheduleItem(prev, date, item));
    if (!tripInfo.id) return;

    const saved = await insertSchedule(tripInfo.id, date, item);
    if (!saved) {
      console.error("[itinerary] insertSchedule failed — skipping linked 준비물/경비 inserts", { date, item });
      return;
    }
    setItineraryDays((prev) =>
      prev.map((day) =>
        day.date === date
          ? { ...day, items: day.items.map((existing) => (existing.id === item.id ? saved : existing)) }
          : day
      )
    );

    await syncPreparationItems(saved.id, prepTitles);
    await syncScheduleExpense(saved.id, date, expenseDraft);
  };

  const updateSchedule = async (date, id, updates, extras = {}) => {
    const { prepTitles = [], expenseDraft = null } = extras;
    setItineraryDays((prev) => updateScheduleItem(prev, date, id, updates));
    updateScheduleRemote(id, updates);

    await syncPreparationItems(id, prepTitles);
    await syncScheduleExpense(id, date, expenseDraft);
  };

  const deleteSchedule = (date, id) => {
    setItineraryDays((prev) => removeScheduleItem(prev, date, id));
    deleteScheduleRemote(id);
  };

  const addExpense = async (item) => {
    setExpenseItems((prev) => addExpenseToList(prev, item));
    if (!tripInfo.id) return null;
    const saved = await insertExpense(tripInfo.id, item);
    if (!saved) {
      console.error("[expenses] insertExpense failed", { item });
      return null;
    }
    setExpenseItems((prev) => prev.map((existing) => (existing.id === item.id ? saved : existing)));
    return saved;
  };

  const updateExpense = (id, updates) => {
    setExpenseItems((prev) => updateExpenseInList(prev, id, updates));
    updateExpenseRemote(id, updates);
  };

  const deleteExpense = (id) => {
    setExpenseItems((prev) => removeExpenseFromList(prev, id));
    deleteExpenseRemote(id);
  };

  const addChecklistItem = async (title, scheduleId = null) => {
    const item = { id: `checklist-${Date.now()}`, title, checked: false, scheduleId };
    setChecklistItems((prev) => [...prev, item]);
    if (!tripInfo.id) return null;
    const saved = await insertChecklistItem(tripInfo.id, item);
    if (!saved) {
      console.error("[checklist] insertChecklistItem failed", { title, scheduleId });
      return null;
    }
    setChecklistItems((prev) => prev.map((existing) => (existing.id === item.id ? saved : existing)));
    return saved;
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
            checklistItems={checklistItems}
            expenseItems={expenseItems}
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
