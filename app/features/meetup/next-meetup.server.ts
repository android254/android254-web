import type { SiteConfig } from "~/core/config.server";
import { createPublicSupabase } from "~/core/supabase.server";
import type { Meetup } from "./meetup";

type SessionRow = {
  id: string;
  title: string;
  starts_at: string;
  speakers: { speaker: { name: string } }[];
};
type EventRow = {
  id: string;
  title: string;
  starts_at: string;
  capacity: number | null;
  venue: { name: string; address: string } | null;
  sessions: SessionRow[];
};
type CountsRow = { going_count: number; session_count: number };

const TIMEOUT_MILLIS = 3_000;
const timeZone = "Africa/Nairobi";
const dateFormat = new Intl.DateTimeFormat("en-US", { timeZone, dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

// The earliest one in any chapter. The page still works without it, so a problem isn't an error.
export async function loadNextMeetup({ supabase }: SiteConfig): Promise<Meetup | null> {
  if (!supabase) return null;
  const client = createPublicSupabase(supabase);
  const signal = AbortSignal.timeout(TIMEOUT_MILLIS);
  try {
    const { data: event, error } = await client
      .from("events")
      .select(
        `id, title, starts_at, capacity, venue:venues(name, address),
        sessions(id, title, starts_at, speakers:session_speakers(speaker:speakers(name)))`,
      )
      .neq("sessions.format", "BREAK")
      .order("starts_at", { referencedTable: "sessions" })
      .order("position", { referencedTable: "sessions.speakers" })
      .eq("status", "SCHEDULED")
      .gt("starts_at", new Date().toISOString())
      .order("starts_at")
      .order("id")
      .limit(1)
      .abortSignal(signal)
      .maybeSingle<EventRow>();
    if (error) throw new Error(error.message);
    if (!event) return null;

    const { data: counts, error: countsError } = await client
      .rpc("event_counts", { p_event_ids: [event.id] })
      .abortSignal(signal)
      .single<CountsRow>();
    if (countsError) throw new Error(countsError.message);
    return toMeetup(event, counts);
  } catch (error) {
    console.error(
      JSON.stringify({ message: "Couldn't load the next meetup", error: String(error) }),
    );
    return null;
  }
}

// Dates are written here because a browser can format them differently from the server.
function toMeetup(event: EventRow, counts: CountsRow): Meetup {
  const { title, starts_at, capacity, venue, sessions } = event;
  const start = new Date(starts_at);
  const partOfDate = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone, ...options }).format(start);
  return {
    title,
    startsAt: start.toISOString(),
    date: dateFormat.format(start),
    time: `${timeFormat.format(start)} EAT`,
    day: {
      month: partOfDate({ month: "short" }),
      date: partOfDate({ day: "numeric" }),
      weekday: partOfDate({ weekday: "short" }),
    },
    venue: venue && `${venue.name}, ${venue.address}`,
    seatsLeft: capacity === null ? null : Math.max(0, capacity - counts.going_count),
    goingCount: counts.going_count,
    sessionCount: counts.session_count,
    talks: sessions.map((session) => ({
      id: session.id,
      title: session.title,
      time: timeFormat.format(new Date(session.starts_at)),
      speakers: session.speakers.map(({ speaker }) => speaker.name),
    })),
  };
}
