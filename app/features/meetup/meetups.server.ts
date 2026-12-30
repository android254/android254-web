import type { SupabaseClient } from "@supabase/supabase-js";
import type { SiteConfig } from "~/core/config.server";
import { createPublicSupabase } from "~/core/supabase.server";
import { photoUrlOf } from "~/core/viewer";
import { isEventDay } from "./calendar";
import type { Meetup, MeetupDetails, MeetupSummary, Session } from "./meetup";
import { dateOf, dayOf, hoursOf, timeOf } from "./meetup-dates.server";
import { phaseOf, type SessionPhase } from "./session-phase";

type SummaryRow = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  capacity: number | null;
  status: "SCHEDULED" | "CANCELLED";
  venue: { name: string; address: string } | null;
  sessions: { format: string }[];
};
type NextRow = Omit<SummaryRow, "sessions"> & {
  sessions: {
    id: string;
    title: string;
    format: string;
    starts_at: string;
    speakers: { speaker: { name: string } }[];
  }[];
};
type SessionRow = {
  id: string;
  title: string;
  description: string;
  format: string;
  starts_at: string;
  ends_at: string;
  stage: SessionPhase | null;
  room: string | null;
  speakers: {
    speaker: {
      id: string;
      name: string;
      headline: string | null;
      company: string | null;
      avatar_url: string | null;
    };
  }[];
};
type DetailsRow = Omit<SummaryRow, "venue" | "sessions"> & {
  description: string;
  doors_open_at: string;
  join_url: string | null;
  cover_image_url: string | null;
  chapter: { name: string };
  venue: {
    name: string;
    address: string;
    directions: string | null;
    map_url: string | null;
  } | null;
  sessions: SessionRow[];
  sponsors: { role: string; sponsor: { name: string; website_url: string | null } }[];
};
type CountsRow = { event_id: string; going_count: number; session_count: number };

const TIMEOUT_MILLIS = 3_000;
const PAST_SHOWN = 20;
const UPCOMING_SHOWN = 50;
const SUMMARY = "id, title, starts_at, ends_at, capacity, status, venue:venues(name, address)";

const SESSIONS = `sessions(id, title, description, format, starts_at, ends_at, stage, room,
  speakers:session_speakers(speaker:speakers(id, name, headline, company, avatar_url)))`;

// The earliest one in any chapter that isn't over. The page still works without it, so a problem isn't an error.
export async function loadNextMeetup(config: SiteConfig): Promise<Meetup | null> {
  const next = await attempt(config, "Couldn't load the next meetup", async (client, signal) => {
    const { data: event, error } = await client
      .from("events")
      .select(
        `${SUMMARY}, sessions(id, title, format, starts_at,
        speakers:session_speakers(speaker:speakers(name)))`,
      )
      .neq("sessions.format", "BREAK")
      .order("starts_at", { referencedTable: "sessions" })
      .order("position", { referencedTable: "sessions.speakers" })
      .eq("status", "SCHEDULED")
      .gt("ends_at", new Date().toISOString())
      .order("starts_at")
      .order("id")
      .limit(1)
      .abortSignal(signal)
      .maybeSingle<NextRow>();
    if (error) throw new Error(error.message);
    if (!event) return null;
    const counts = await countsOf(client, [event.id], signal);
    return {
      ...toSummary(event, counts),
      isToday: isEventDay({ startsAt: event.starts_at, endsAt: event.ends_at }, new Date()),
      talks: event.sessions.map(({ id, title, starts_at, speakers }) => ({
        id,
        title,
        time: timeOf(starts_at),
        speakers: speakers.map(({ speaker }) => speaker.name),
      })),
    };
  });
  return next.ok ? next.value : null;
}

export type MeetupLists = { upcoming: MeetupSummary[]; past: MeetupSummary[] };

// In every chapter. Past ones are the latest first. Null when they couldn't be loaded.
export async function loadMeetups(config: SiteConfig): Promise<MeetupLists | null> {
  const lists = await attempt(config, "Couldn't load the meetups", async (client, signal) => {
    const now = new Date().toISOString();
    const events = () => client.from("events").select(`${SUMMARY}, sessions(format)`);
    const [upcoming, past] = await Promise.all([
      events()
        .gt("ends_at", now)
        .order("starts_at")
        .order("id")
        .limit(UPCOMING_SHOWN)
        .abortSignal(signal)
        .overrideTypes<SummaryRow[], { merge: false }>(),
      events()
        .lte("ends_at", now)
        .eq("status", "SCHEDULED")
        .order("starts_at", { ascending: false })
        .order("id")
        .limit(PAST_SHOWN)
        .abortSignal(signal)
        .overrideTypes<SummaryRow[], { merge: false }>(),
    ]);
    if (upcoming.error) throw new Error(upcoming.error.message);
    if (past.error) throw new Error(past.error.message);
    const ids = [...upcoming.data, ...past.data].map(({ id }) => id);
    const counts = await countsOf(client, ids, signal);
    const summarise = (event: SummaryRow) => toSummary(event, counts);
    return { upcoming: upcoming.data.map(summarise), past: past.data.map(summarise) };
  });
  return lists.ok ? lists.value : null;
}

export type MeetupAnswer = { ok: true; value: MeetupDetails | null } | { ok: false };

// The value is null when there's no such event.
export const loadMeetup = (config: SiteConfig, id: string): Promise<MeetupAnswer> =>
  attempt(config, "Couldn't load the event", async (client, signal) => {
    const [{ data: event, error }, counts, topics, organisers] = await Promise.all([
      client
        .from("events")
        .select(
          `id, title, starts_at, ends_at, capacity, status, description, doors_open_at, join_url,
          cover_image_url, chapter:chapters(name), venue:venues(name, address, directions, map_url),
          ${SESSIONS},
          sponsors:event_sponsors(role, sponsor:sponsors(name, website_url))`,
        )
        .eq("id", id)
        .order("starts_at", { referencedTable: "sessions" })
        .order("id", { referencedTable: "sessions" })
        .order("position", { referencedTable: "sessions.speakers" })
        .abortSignal(signal)
        .maybeSingle<DetailsRow>(),
      countsOf(client, [id], signal),
      topicsOf(client, id, signal),
      organisersOf(client, id, signal),
    ]);
    if (error) throw new Error(error.message);
    return event && { ...toDetails(event, counts), topics, organisers };
  });

// The programme by itself, which changes while the meetup is on. The value is null when there's no
// such event.
export const loadSessions = (config: SiteConfig, id: string) =>
  attempt(config, "Couldn't load the event's sessions", async (client, signal) => {
    const { data: event, error } = await client
      .from("events")
      .select(SESSIONS)
      .eq("id", id)
      .order("starts_at", { referencedTable: "sessions" })
      .order("id", { referencedTable: "sessions" })
      .order("position", { referencedTable: "sessions.speakers" })
      .abortSignal(signal)
      .maybeSingle<Pick<DetailsRow, "sessions">>();
    if (error) throw new Error(error.message);
    const now = new Date();
    return event && event.sessions.map((session) => toSession(session, now));
  });

// The page is still useful without its topics and organisers, so a problem isn't an error.
async function topicsOf(client: SupabaseClient, id: string, signal: AbortSignal) {
  const { data, error } = await client
    .from("event_topics")
    .select("topic:topics(id, name)")
    .eq("event_id", id)
    .abortSignal(signal)
    .overrideTypes<{ topic: { id: string; name: string } | null }[], { merge: false }>();
  if (error) logMissing("topics", error.message);
  return (data ?? [])
    .flatMap(({ topic }) => topic ?? [])
    .sort((a, b) => a.name.localeCompare(b.name));
}

type OrganiserRow = { id: string; display_name: string; avatar_url: string | null };

async function organisersOf(client: SupabaseClient, id: string, signal: AbortSignal) {
  const { data, error } = await client
    .rpc("event_organiser_summaries", { p_event_ids: [id] })
    .abortSignal(signal);
  if (error) logMissing("organisers", error.message);
  return ((data ?? []) as OrganiserRow[]).map((row) => ({
    id: row.id,
    name: row.display_name,
    photoUrl: photoUrlOf(row.avatar_url),
  }));
}

const logMissing = (what: string, error: string) =>
  console.error(JSON.stringify({ message: `Couldn't load the event's ${what}`, error }));

async function attempt<T>(
  { supabase }: SiteConfig,
  message: string,
  load: (client: SupabaseClient, signal: AbortSignal) => Promise<T>,
): Promise<{ ok: true; value: T } | { ok: false }> {
  if (!supabase) return { ok: false };
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MILLIS);
    return { ok: true, value: await load(createPublicSupabase(supabase), signal) };
  } catch (error) {
    console.error(JSON.stringify({ message, error: String(error) }));
    return { ok: false };
  }
}

async function countsOf(
  client: SupabaseClient,
  ids: string[],
  signal: AbortSignal,
): Promise<Map<string, CountsRow>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await client
    .rpc("event_counts", { p_event_ids: ids })
    .abortSignal(signal);
  if (error) throw new Error(error.message);
  return new Map((data as CountsRow[]).map((row) => [row.event_id, row]));
}

function toSummary(event: SummaryRow, counts: Map<string, CountsRow>): MeetupSummary {
  const { id, title, starts_at, ends_at, capacity, status, venue } = event;
  const { going_count: goingCount = 0, session_count: sessionCount = 0 } = counts.get(id) ?? {};
  return {
    id,
    title,
    startsAt: new Date(starts_at).toISOString(),
    date: dateOf(starts_at),
    time: `${timeOf(starts_at)} EAT`,
    day: dayOf(starts_at),
    venue: venue && `${venue.name}, ${venue.address}`,
    seatsLeft: capacity === null ? null : Math.max(0, capacity - goingCount),
    goingCount,
    sessionCount,
    isWorkshop: event.sessions.some(({ format }) => format === "WORKSHOP"),
    isCancelled: status === "CANCELLED",
    isOver: new Date(ends_at).getTime() <= Date.now(),
  };
}

const formats: Record<string, string> = {
  PANEL: "Panel",
  WORKSHOP: "Workshop",
  LIGHTNING: "Lightning talks",
};

const secureUrl = (url: string | null) => (url?.startsWith("https://") ? url : null);

const toSession = (session: SessionRow, now: Date): Session => ({
  id: session.id,
  title: session.title,
  description: session.description,
  isBreak: session.format === "BREAK",
  format: formats[session.format] ?? null,
  time: hoursOf(session.starts_at, session.ends_at),
  room: session.room,
  isLive:
    phaseOf({ startsAt: session.starts_at, endsAt: session.ends_at, stage: session.stage }, now) ===
    "LIVE",
  speakers: session.speakers.map(({ speaker: { id, name, headline, company, avatar_url } }) => ({
    id,
    name,
    about: [headline, company].filter(Boolean).join(", "),
    photoUrl: photoUrlOf(avatar_url),
  })),
});

function toDetails(
  event: DetailsRow,
  counts: Map<string, CountsRow>,
): Omit<MeetupDetails, "topics" | "organisers"> {
  const now = new Date();
  return {
    ...toSummary(event, counts),
    isToday: isEventDay({ startsAt: event.starts_at, endsAt: event.ends_at }, now),
    chapter: event.chapter.name,
    description: event.description,
    doorsOpen:
      Date.parse(event.doors_open_at) === Date.parse(event.starts_at)
        ? null
        : timeOf(event.doors_open_at),
    hours: `${hoursOf(event.starts_at, event.ends_at)} EAT`,
    directions: event.venue?.directions ?? null,
    mapUrl: secureUrl(event.venue?.map_url ?? null),
    joinUrl: secureUrl(event.join_url),
    posterUrl: event.cover_image_url,
    sessions: event.sessions.map((session) => toSession(session, now)),
    sponsors: event.sponsors
      .map(({ role, sponsor }) => ({
        name: sponsor.name,
        url: secureUrl(sponsor.website_url),
        isHost: role === "HOST",
      }))
      .sort((a, b) => Number(b.isHost) - Number(a.isHost) || a.name.localeCompare(b.name)),
  };
}
