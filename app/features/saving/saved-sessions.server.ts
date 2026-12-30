import { callApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { createSupabase } from "~/core/supabase.server";
import { hasSession } from "~/core/viewer.server";
import type { SavedSessions } from "./saved-sessions";

const TIMEOUT_MILLIS = 3_000;

const noCounts = (): Promise<Record<string, number>> => Promise.resolve({});

// The same saved sessions as in the app.
// Return `headers` with the response, or refreshed sessions are lost.
export function openSavedSessions(request: Request, config: SiteConfig) {
  const supabase = config.supabase && hasSession(request) ? createSupabase(request, config) : null;
  const headers = supabase?.headers ?? new Headers();
  if (!supabase) {
    const signedOut: ApiResult<never> = { ok: false, reason: "signedOut", field: null };
    const change = () => Promise.resolve(signedOut);
    return { headers, load: () => Promise.resolve(null), counts: noCounts, change };
  }
  const { client } = supabase;

  // The sessions of an event that the member speaks at.
  const speakingAt = async (eventId: string): Promise<string[]> => {
    const { data: session } = await client.auth.getClaims();
    if (!session) return [];
    const { data, error } = await client
      .from("sessions")
      .select("id, session_speakers!inner(speaker:speakers!inner(member_id))")
      .eq("event_id", eventId)
      .eq("session_speakers.speaker.member_id", session.claims.sub)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MILLIS))
      .overrideTypes<{ id: string }[], { merge: false }>();
    if (error) {
      console.error(
        JSON.stringify({ message: "Couldn't load the sessions", error: error.message }),
      );
    }
    return (data ?? []).map(({ id }) => id);
  };

  const countsOf = async (ids: readonly string[]): Promise<Record<string, number>> =>
    Object.fromEntries((await Promise.all(ids.map(countOf))).flat());

  const countOf = async (sessionId: string): Promise<[string, number][]> => {
    const path = `sessions/${encodeURIComponent(sessionId)}/saves`;
    const saves = await callApi<{ count: number }>(client, path);
    return saves.ok ? [[sessionId, saves.value.count]] : [];
  };

  return {
    headers,
    // Null when signed out, or when it couldn't be loaded.
    async load(eventId: string): Promise<SavedSessions | null> {
      const [saved, counts] = await Promise.all([
        callApi<{ items: string[] }>(client, "me/saved-sessions"),
        speakingAt(eventId).then(countsOf),
      ]);
      if (!saved.ok) return null;
      return { savedIds: saved.value.items, counts };
    },
    // For the sessions the member speaks at. The backend refuses any other.
    counts: countsOf,
    change: (sessionId: string, isSaved: boolean) =>
      callApi<unknown>(client, `me/saved-sessions/${encodeURIComponent(sessionId)}`, {
        method: isSaved ? "PUT" : "DELETE",
      }),
  };
}
