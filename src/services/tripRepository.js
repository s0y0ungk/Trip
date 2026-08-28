import { supabase, isSupabaseConfigured, ensureSession, getCurrentUser } from "./supabaseClient.js";

/**
 * Supabase row <-> React state shape mappers and query functions for the
 * trips/itinerary_days/schedules/places/expenses/checklist_items tables.
 * Every exported function is safe to call even when Supabase isn't
 * configured (returns null/no-ops) and never throws — callers in App.jsx
 * treat a null/failed result as "keep whatever's already in local state
 * (localStorage-seeded)", so Supabase is a best-effort sync layer on top
 * of the existing local-first app, not a hard dependency.
 */

function logFailure(action, err) {
  console.warn(`[supabase] ${action} failed`, err?.message || err);
}

// ---- trips ----------------------------------------------------------

function tripFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    destination: row.destination,
    startDate: row.start_date,
    endDate: row.end_date,
  };
}

function tripToRow(formValues) {
  return {
    name: formValues.name,
    destination: formValues.destination,
    start_date: formValues.startDate,
    end_date: formValues.endDate,
  };
}

export async function createTrip(formValues) {
  if (!isSupabaseConfigured) return null;
  try {
    // owner_id is sent explicitly rather than left to the column's
    // DEFAULT auth.uid() — both read the same JWT within one request, so
    // this shouldn't behave differently, but auth.getUser() re-validates
    // against the Auth server (unlike a locally-cached session) and lets
    // us fail fast with a clear reason if there's genuinely no user yet,
    // instead of letting an ownerless insert reach Postgres at all.
    const user = await getCurrentUser();
    if (!user) {
      logFailure("createTrip", new Error("no authenticated user — skipping insert"));
      return null;
    }

    const payload = { ...tripToRow(formValues), owner_id: user.id };

    if (import.meta.env.DEV) {
      console.info("[supabase][debug] createTrip owner check", {
        hasUser: true,
        isAnonymous: user.is_anonymous ?? null,
      });
    }

    const { data, error } = await supabase.from("trips").insert(payload).select().single();
    if (error) throw error;

    if (import.meta.env.DEV) {
      console.info("[supabase][debug] createTrip result", { ownerMatchesUser: data.owner_id === user.id });
    }

    return tripFromRow(data);
  } catch (err) {
    logFailure("createTrip", err);
    return null;
  }
}

export async function updateTrip(id, formValues) {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    const { data, error } = await supabase.from("trips").update(tripToRow(formValues)).eq("id", id).select().single();
    if (error) throw error;
    return tripFromRow(data);
  } catch (err) {
    logFailure("updateTrip", err);
    return null;
  }
}

// ---- places -----------------------------------------------------------

function placeFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    image: row.image,
    address: row.address,
    category: row.category,
    description: row.description,
    url: row.url,
    latitude: row.latitude,
    longitude: row.longitude,
  };
}

function placeToRow(tripId, place) {
  return {
    trip_id: tripId,
    name: place.name,
    image: place.image,
    address: place.address,
    category: place.category,
    description: place.description,
    url: place.url,
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

const PLACE_UPDATE_FIELDS = ["name", "image", "address", "category", "description", "url", "latitude", "longitude"];

function placeUpdatesToRow(updates) {
  const row = {};
  for (const key of PLACE_UPDATE_FIELDS) {
    if (key in updates) row[key] = updates[key];
  }
  return row;
}

export async function insertPlace(tripId, place) {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    const { data, error } = await supabase.from("places").insert(placeToRow(tripId, place)).select().single();
    if (error) throw error;
    return placeFromRow(data);
  } catch (err) {
    logFailure("insertPlace", err);
    return null;
  }
}

export async function updatePlace(id, updates) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("places").update(placeUpdatesToRow(updates)).eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("updatePlace", err);
  }
}

export async function deletePlace(id) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("places").delete().eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("deletePlace", err);
  }
}

// ---- expenses -----------------------------------------------------------

function expenseFromRow(row) {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    amount: row.amount,
    date: row.date,
    memo: row.memo,
    scheduleId: row.schedule_id,
  };
}

function expenseToRow(tripId, expense) {
  return {
    trip_id: tripId,
    category: expense.category,
    title: expense.title,
    amount: expense.amount,
    date: expense.date,
    memo: expense.memo,
    schedule_id: expense.scheduleId ?? null,
  };
}

const EXPENSE_UPDATE_FIELD_MAP = {
  category: "category",
  title: "title",
  amount: "amount",
  date: "date",
  memo: "memo",
  scheduleId: "schedule_id",
};

function expenseUpdatesToRow(updates) {
  const row = {};
  for (const [clientKey, columnKey] of Object.entries(EXPENSE_UPDATE_FIELD_MAP)) {
    if (clientKey in updates) row[columnKey] = updates[clientKey];
  }
  return row;
}

export async function insertExpense(tripId, expense) {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    const { data, error } = await supabase.from("expenses").insert(expenseToRow(tripId, expense)).select().single();
    if (error) throw error;
    return expenseFromRow(data);
  } catch (err) {
    logFailure("insertExpense", err);
    return null;
  }
}

export async function updateExpense(id, updates) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("expenses").update(expenseUpdatesToRow(updates)).eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("updateExpense", err);
  }
}

export async function deleteExpense(id) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("deleteExpense", err);
  }
}

// ---- itinerary_days / schedules ------------------------------------------

function scheduleFromRow(row) {
  return {
    id: row.id,
    time: row.time,
    title: row.title,
    description: row.description,
    category: row.category,
    placeId: row.place_id,
  };
}

function scheduleToRow(dayId, item) {
  return {
    day_id: dayId,
    time: item.time,
    title: item.title,
    description: item.description,
    category: item.category,
    place_id: item.placeId || null,
  };
}

const SCHEDULE_UPDATE_FIELD_MAP = {
  time: "time",
  title: "title",
  description: "description",
  category: "category",
  placeId: "place_id",
};

function scheduleUpdatesToRow(updates) {
  const row = {};
  for (const [clientKey, columnKey] of Object.entries(SCHEDULE_UPDATE_FIELD_MAP)) {
    if (clientKey in updates) row[columnKey] = updates[clientKey];
  }
  return row;
}

/** Groups flat day + schedule rows into the client's nested itineraryDays
 * shape — shared by fetchTripData() and getSharedTripByToken() so both read
 * paths reshape the same way. */
function buildItineraryDaysTree(dayRows, scheduleRows) {
  return dayRows.map((day) => ({
    id: day.id,
    date: day.date,
    items: scheduleRows.filter((row) => row.day_id === day.id).map(scheduleFromRow),
  }));
}

/** Finds (or, atomically via upsert, creates) the itinerary_days row for
 * this trip+date and returns its id. Relies on a UNIQUE(trip_id, date)
 * constraint (added by the migration) so two rapid inserts for the same
 * new date can't race into two day rows. */
async function ensureItineraryDay(tripId, date) {
  const { data, error } = await supabase
    .from("itinerary_days")
    .upsert({ trip_id: tripId, date }, { onConflict: "trip_id,date" })
    .select()
    .single();
  if (error) throw error;
  return data.id;
}

export async function insertSchedule(tripId, date, item) {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    const dayId = await ensureItineraryDay(tripId, date);
    const { data, error } = await supabase.from("schedules").insert(scheduleToRow(dayId, item)).select().single();
    if (error) throw error;
    return scheduleFromRow(data);
  } catch (err) {
    logFailure("insertSchedule", err);
    return null;
  }
}

export async function updateSchedule(id, updates) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("schedules").update(scheduleUpdatesToRow(updates)).eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("updateSchedule", err);
  }
}

export async function deleteSchedule(id) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("schedules").delete().eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("deleteSchedule", err);
  }
}

// ---- checklist_items ------------------------------------------------------

function checklistItemFromRow(row) {
  return { id: row.id, title: row.title, checked: row.checked, scheduleId: row.schedule_id };
}

function checklistItemToRow(tripId, item) {
  return {
    trip_id: tripId,
    title: item.title,
    checked: item.checked ?? false,
    schedule_id: item.scheduleId ?? null,
  };
}

const CHECKLIST_UPDATE_FIELD_MAP = { title: "title", checked: "checked", scheduleId: "schedule_id" };

function checklistUpdatesToRow(updates) {
  const row = {};
  for (const [clientKey, columnKey] of Object.entries(CHECKLIST_UPDATE_FIELD_MAP)) {
    if (clientKey in updates) row[columnKey] = updates[clientKey];
  }
  return row;
}

export async function insertChecklistItem(tripId, item) {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    const { data, error } = await supabase
      .from("checklist_items")
      .insert(checklistItemToRow(tripId, item))
      .select()
      .single();
    if (error) throw error;
    return checklistItemFromRow(data);
  } catch (err) {
    logFailure("insertChecklistItem", err);
    return null;
  }
}

export async function updateChecklistItem(id, updates) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("checklist_items").update(checklistUpdatesToRow(updates)).eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("updateChecklistItem", err);
  }
}

export async function deleteChecklistItem(id) {
  if (!isSupabaseConfigured) return;
  try {
    await ensureSession();
    const { error } = await supabase.from("checklist_items").delete().eq("id", id);
    if (error) throw error;
  } catch (err) {
    logFailure("deleteChecklistItem", err);
  }
}

// ---- full trip fetch ------------------------------------------------------

/**
 * Fetches the current owner's trip plus every child table, reshaped to
 * match the existing React state shape. Returns null only on a hard
 * failure (network/query error) so the caller keeps its localStorage-seeded
 * state untouched; returns a valid (possibly empty) result when Supabase is
 * reachable but there's simply no trip yet — that's a legitimate state, not
 * a failure, and becomes the new source of truth once you're connected.
 */
export async function fetchTripData() {
  if (!isSupabaseConfigured) return null;

  try {
    await ensureSession();

    const { data: tripRows, error: tripError } = await supabase.from("trips").select("*").limit(1);
    if (tripError) throw tripError;

    if (!tripRows || tripRows.length === 0) {
      return { tripInfo: null, itineraryDays: [], placesList: [], expenseItems: [], checklistItems: [] };
    }

    const tripRow = tripRows[0];
    const tripId = tripRow.id;

    const [daysRes, placesRes, expensesRes, checklistRes] = await Promise.all([
      supabase.from("itinerary_days").select("*").eq("trip_id", tripId),
      supabase.from("places").select("*").eq("trip_id", tripId),
      supabase.from("expenses").select("*").eq("trip_id", tripId),
      supabase.from("checklist_items").select("*").eq("trip_id", tripId),
    ]);
    if (daysRes.error) throw daysRes.error;
    if (placesRes.error) throw placesRes.error;
    if (expensesRes.error) throw expensesRes.error;
    if (checklistRes.error) throw checklistRes.error;

    const dayRows = daysRes.data || [];
    const dayIds = dayRows.map((day) => day.id);

    const schedulesRes = dayIds.length
      ? await supabase.from("schedules").select("*").in("day_id", dayIds)
      : { data: [], error: null };
    if (schedulesRes.error) throw schedulesRes.error;
    const scheduleRows = schedulesRes.data || [];

    const itineraryDays = buildItineraryDaysTree(dayRows, scheduleRows);

    return {
      tripInfo: tripFromRow(tripRow),
      itineraryDays,
      placesList: (placesRes.data || []).map(placeFromRow),
      expenseItems: (expensesRes.data || []).map(expenseFromRow),
      checklistItems: (checklistRes.data || []).map(checklistItemFromRow),
    };
  } catch (err) {
    logFailure("fetchTripData, keeping local state", err);
    return null;
  }
}

// ---- read-only sharing ------------------------------------------------

/** 32 random bytes (256 bits) as a hex string — long enough that guessing
 * is infeasible, which is the actual security boundary for a bearer-token
 * share link (see the migration file for why this can't be an RLS rule). */
function generateShareToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const UNIQUE_VIOLATION = "23505";

/** The current active share link's token for a trip, or null if none —
 * owner-only (trip_shares RLS only lets the trip's owner read its rows). */
export async function getActiveShareLink(tripId) {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    const { data, error } = await supabase
      .from("trip_shares")
      .select("share_token")
      .eq("trip_id", tripId)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data ? data.share_token : null;
  } catch (err) {
    logFailure("getActiveShareLink", err);
    return null;
  }
}

/** Creates a brand-new active share link, retrying on the astronomically
 * unlikely event of a token collision. */
export async function createShareLink(tripId) {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const token = generateShareToken();
      const { data, error } = await supabase
        .from("trip_shares")
        .insert({ trip_id: tripId, share_token: token, is_active: true })
        .select("share_token")
        .single();
      if (!error) return data.share_token;
      if (error.code !== UNIQUE_VIOLATION) throw error;
    }
    throw new Error("could not generate a unique share token after 3 attempts");
  } catch (err) {
    logFailure("createShareLink", err);
    return null;
  }
}

/** Reuses the trip's current active share link if one exists, otherwise
 * creates a new one — "여행 공유하기" should show the same link every time
 * until the owner explicitly turns sharing off. */
export async function getOrCreateShareLink(tripId) {
  const existing = await getActiveShareLink(tripId);
  if (existing) return existing;
  return createShareLink(tripId);
}

/** Turns off the trip's current active share link(s). Owner-only via RLS —
 * a non-owner session has no rows to match here at all. */
export async function deactivateShareLink(tripId) {
  if (!isSupabaseConfigured) return false;
  try {
    await ensureSession();
    const { error } = await supabase
      .from("trip_shares")
      .update({ is_active: false })
      .eq("trip_id", tripId)
      .eq("is_active", true);
    if (error) throw error;
    return true;
  } catch (err) {
    logFailure("deactivateShareLink", err);
    return false;
  }
}

/**
 * Fetches a trip (+ every child table) for an anonymous viewer via the
 * get_shared_trip() Postgres function — the only path a non-owner has to
 * this data (see the migration file). Returns
 * `{ status: "ok", tripInfo, itineraryDays, placesList, expenseItems, checklistItems }`
 * or `{ status: "not_found" | "inactive" | "error" }`. Reuses the exact same
 * row mappers as fetchTripData() since the function returns raw-column JSON.
 */
export async function getSharedTripByToken(token) {
  if (!isSupabaseConfigured) return { status: "error" };
  try {
    await ensureSession();
    const { data, error } = await supabase.rpc("get_shared_trip", { p_token: token });
    if (error) throw error;
    if (!data || data.status !== "ok") {
      return { status: data?.status || "error" };
    }

    return {
      status: "ok",
      tripInfo: tripFromRow(data.trip),
      itineraryDays: buildItineraryDaysTree(data.itineraryDays || [], data.schedules || []),
      placesList: (data.places || []).map(placeFromRow),
      expenseItems: (data.expenses || []).map(expenseFromRow),
      checklistItems: (data.checklistItems || []).map(checklistItemFromRow),
    };
  } catch (err) {
    logFailure("getSharedTripByToken", err);
    return { status: "error" };
  }
}
