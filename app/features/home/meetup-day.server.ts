import { openApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { isEventDay } from "~/features/meetup/calendar";
import { hoursOf, timeOf } from "~/features/meetup/meetup-dates.server";
import { nowAndNext, type SessionTimes } from "~/features/meetup/session-phase";
import { toTicket, type ApiTicket } from "~/features/ticket/ticket.server";
import { toUpdates, type ApiUpdate } from "~/features/updates/updates.server";
import type { DaySession, MeetupDay } from "./meetup-day";

type ApiEvent = {
  id: string;
  title: string;
  status: string;
  startsAt: string;
  endsAt: string;
  doorsOpenAt: string;
  location: { type: "IN_PERSON"; venue: MeetupDay["venue"] } | { type: "ONLINE" };
  sponsors: { sponsor: { name: string; websiteUrl: string | null }; role: string }[];
};
type ApiSession = SessionTimes & {
  id: string;
  title: string;
  room: string | null;
  speakers: { name: string }[];
};

// Return `headers` with the response, or refreshed sessions are lost.
export function openMeetupDay(request: Request, config: SiteConfig) {
  const { headers, call } = openApi(request, config);
  return {
    headers,

    // Null when it isn't the day, or when they aren't coming. The backend only gives a ticket to
    // people who are going and to organisers.
    async load(eventId: string): Promise<ApiResult<MeetupDay | null>> {
      const path = `events/${encodeURIComponent(eventId)}`;
      const [event, sessions, ticket, updates] = await Promise.all([
        call<ApiEvent>(path),
        call<{ items: ApiSession[] }>(`${path}/sessions`),
        call<ApiTicket>(`${path}/ticket`),
        call<{ items: ApiUpdate[] }>(`${path}/updates`),
      ]);
      if (!ticket.ok && ticket.reason === "notFound") return { ok: true, value: null };
      if (!ticket.ok) return ticket;
      if (!event.ok) return event;
      // The rest of the day is still useful without its sessions and updates.
      const items = sessions.ok ? sessions.value.items : [];
      const newest = updates.ok ? updates.value.items.slice(0, 1) : [];
      return { ok: true, value: toDay(event.value, items, ticket.value, newest) };
    },
  };
}

function toDay(
  event: ApiEvent,
  sessions: ApiSession[],
  ticket: ApiTicket,
  updates: ApiUpdate[],
): MeetupDay | null {
  const { location, status, endsAt } = event;
  const at = new Date();
  const isOver = Date.parse(endsAt) <= at.getTime();
  if (location.type !== "IN_PERSON" || status !== "SCHEDULED" || isOver) return null;
  if (!isEventDay(event, at)) return null;
  const { now, next } = nowAndNext(sessions, at);
  const { name, address, directions, mapUrl, wifi } = location.venue;
  const host = event.sponsors.find(({ role }) => role === "HOST")?.sponsor;
  return {
    eventId: event.id,
    title: event.title,
    doorsOpen: timeOf(event.doorsOpenAt),
    update: toUpdates(updates, at)[0] ?? null,
    ticket: toTicket(ticket, event, at),
    now: now && toSession(now),
    next: next && toSession(next),
    venue: { name, address, directions, mapUrl: secureUrl(mapUrl), wifi },
    host: host ? { name: host.name, url: secureUrl(host.websiteUrl) } : null,
  };
}

const secureUrl = (url: string | null) => (url?.startsWith("https://") ? url : null);

const toSession = ({ id, title, startsAt, endsAt, room, speakers }: ApiSession): DaySession => ({
  id,
  title,
  time: hoursOf(startsAt, endsAt),
  details: [speakers.map(({ name }) => name).join(", "), room].filter(Boolean).join(" · "),
});
