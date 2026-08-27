import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** Supabase client, or null when the env vars aren't set (e.g. no .env yet,
 * or a preview deploy without secrets configured) — callers must check
 * isSupabaseConfigured before using it, never call methods on a null
 * client. Kept nullable rather than throwing so the app still boots and
 * runs entirely off localStorage when Supabase isn't configured. */
export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export const isSupabaseConfigured = Boolean(supabase);

if (import.meta.env.DEV) {
  // Presence-only — never logs the key/URL values themselves.
  console.info("[supabase][debug] env vars present:", { hasUrl: Boolean(supabaseUrl), hasKey: Boolean(supabaseKey) });
}

let sessionPromise = null;

async function resolveSession() {
  const { data: existing } = await supabase.auth.getSession();
  let session = existing.session;

  if (!session) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      // Surfaced even outside DEV — this is the one failure every caller's
      // try/catch needs a real reason for, not just a silent empty result.
      console.warn("[supabase] anonymous sign-in failed:", error.message);
      throw error;
    }
    session = data.session;
  }

  if (import.meta.env.DEV) {
    // Booleans/flags only — never the access token.
    console.info("[supabase][debug] session:", {
      hasSession: Boolean(session),
      hasUserId: Boolean(session?.user?.id),
      isAnonymous: session?.user?.is_anonymous ?? null,
    });
  }

  return session;
}

/**
 * Resolves once an auth session exists, signing in anonymously only if none
 * is already stored — never unconditionally, since supabase-js persists the
 * session to localStorage and a fresh anonymous sign-in on every load would
 * mint a new auth.uid() each time, orphaning every trip row RLS-scoped to
 * the previous one. Memoized at module scope (not inside a component
 * effect) so concurrent callers — including React StrictMode's double
 * mount in dev — all await the same in-flight call instead of racing, and
 * so every query in tripRepository.js genuinely waits for a session before
 * it fires (no request can reach `trips` while sessionPromise is pending).
 *
 * Throws (doesn't just resolve to null) when sign-in fails, and only
 * memoizes success — a failed attempt clears the memo so the next call
 * retries instead of being stuck unauthenticated for the rest of the page
 * session. Every tripRepository.js function already wraps its body in
 * try/catch, so a thrown/rejected ensureSession() is caught there and
 * treated the same as any other Supabase failure: fall back to local state.
 */
export function ensureSession() {
  if (!isSupabaseConfigured) return Promise.resolve(null);

  if (!sessionPromise) {
    sessionPromise = resolveSession().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }

  return sessionPromise;
}

/**
 * Ensures a session exists, then re-validates it against the Auth server
 * (auth.getUser() makes a real round trip, unlike trusting the locally
 * cached session.user) and returns that server-confirmed user. Used
 * anywhere a row needs an explicit owner_id — a DEFAULT auth.uid() on the
 * column only resolves auth.uid() using the same JWT this returns, so if a
 * write still gets rejected with this user.id sent explicitly, the DEFAULT
 * was never the issue. Returns null (never throws) if there's no valid
 * user, so callers can bail out before attempting a write.
 */
export async function getCurrentUser() {
  if (!isSupabaseConfigured) return null;
  try {
    await ensureSession();
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.warn("[supabase] getUser failed:", error.message);
      return null;
    }
    return data.user;
  } catch (err) {
    console.warn("[supabase] getCurrentUser failed:", err.message);
    return null;
  }
}
