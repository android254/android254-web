import { callApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { createSupabase } from "~/core/supabase.server";
import { hasSession } from "~/core/viewer.server";
import type { Rsvp } from "./meetup";

type RsvpRow = { status: string; waitlist_position: number | null };

const TIMEOUT_MILLIS = 3_000;

// Return `headers` with the response, or refreshed sessions are lost.
export function openRsvps(request: Request, config: SiteConfig) {
  const supabase = config.supabase && hasSession(request) ? createSupabase(request, config) : null;
  return {
    headers: supabase?.headers ?? new Headers(),

    // Read straight from the database, because the home page waits for it. Null when it's not known.
    async mine(eventId: string): Promise<Rsvp | null> {
      if (!supabase) return null;
      const signal = AbortSignal.timeout(TIMEOUT_MILLIS);
      const event = { p_event_id: eventId };
      try {
        const [rsvp, manages] = await Promise.all([
          supabase.client.rpc("my_rsvp", event).abortSignal(signal).maybeSingle<RsvpRow>(),
          supabase.client.rpc("manages_event", event).abortSignal(signal),
        ]);
        if (manages.data === true) return { status: "organising" };
        if (rsvp.error) throw new Error(rsvp.error.message);
        return rsvp.data && toRsvp(rsvp.data);
      } catch (error) {
        console.error(JSON.stringify({ message: "Couldn't load the RSVP", error: String(error) }));
        return null;
      }
    },

    // The IDs of the events the member is going to.
    async goingTo(): Promise<string[]> {
      if (!supabase) return [];
      try {
        const { data, error } = await supabase.client
          .from("rsvps")
          .select("event_id")
          .eq("status", "GOING")
          .abortSignal(AbortSignal.timeout(TIMEOUT_MILLIS))
          .overrideTypes<{ event_id: string }[], { merge: false }>();
        if (error) throw new Error(error.message);
        return data.map(({ event_id }) => event_id);
      } catch (error) {
        console.error(JSON.stringify({ message: "Couldn't load the RSVPs", error: String(error) }));
        return [];
      }
    },

    change: (eventId: string, going: boolean): Promise<ApiResult<unknown>> =>
      supabase
        ? callApi(supabase.client, `events/${encodeURIComponent(eventId)}/rsvp`, {
            method: going ? "POST" : "DELETE",
          })
        : Promise.resolve({ ok: false, reason: "signedOut", field: null }),
  };
}

function toRsvp({ status, waitlist_position }: RsvpRow): Rsvp {
  if (status === "GOING") return { status: "going" };
  if (status === "WAITLISTED") return { status: "waitlisted", position: waitlist_position ?? 1 };
  return { status: "none" };
}
