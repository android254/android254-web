import { redirect } from "react-router";
import { encode } from "uqr";
import { openApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { isEventDay } from "~/features/meetup/calendar";
import { dayOf, timeOf } from "~/features/meetup/meetup-dates.server";
import type { CheckedIn, QrDrawing, Ticket } from "./ticket";

export type ApiTicket = {
  attendeeName: string;
  entryType: string;
  qrPayload: string;
  shortCode: string;
  // Null until the holder is checked in, and again after an undo.
  checkedInAt: string | null;
};
type ApiEvent = { id: string; title: string; startsAt: string; endsAt: string };

const entries: Record<string, string> = {
  SPEAKER: "Speaker",
  ORGANISER: "Organiser",
  SPONSOR: "Sponsor",
  VOLUNTEER: "Volunteer",
};

const WELCOME_WINDOW_MILLIS = 120_000;

// Scanners need this much white around a code.
const QR_MARGIN = 4;

// The backend only gives a ticket to people on the guest list.
// Return `headers` with the response, or refreshed sessions are lost.
export function openTickets(request: Request, config: SiteConfig) {
  const { headers, call } = openApi(request, config);
  const eventOf = (eventId: string) => `events/${encodeURIComponent(eventId)}`;
  const ticketOf = (eventId: string) => call<ApiTicket>(`${eventOf(eventId)}/ticket`);
  return {
    headers,

    async mine(eventId: string): Promise<ApiResult<Ticket>> {
      const [ticket, event] = await Promise.all([
        ticketOf(eventId),
        call<ApiEvent>(eventOf(eventId)),
      ]);
      if (!ticket.ok) return ticket;
      if (!event.ok) return event;
      return { ok: true, value: toTicket(ticket.value, event.value, new Date()) };
    },

    // Null when they aren't checked in, or when it isn't known.
    async checkIn(eventId: string): Promise<CheckedIn | null> {
      const ticket = await ticketOf(eventId);
      return ticket.ok ? toCheckedIn(ticket.value.checkedInAt, new Date()) : null;
    },

    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}

export function toTicket(ticket: ApiTicket, event: ApiEvent, now: Date): Ticket {
  const { id, title, startsAt, endsAt } = event;
  const { weekday, date, month } = dayOf(startsAt);
  const day = `${weekday} ${date} ${month}`;
  return {
    eventId: id,
    eventTitle: title,
    startsAt,
    endsAt,
    when: `${day}, ${timeOf(startsAt)}`,
    day: isEventDay(event, now) ? "Today" : day,
    attendeeName: ticket.attendeeName,
    entry: entries[ticket.entryType] ?? "General admission",
    shortCode: ticket.shortCode,
    qr: drawQr(ticket.qrPayload),
    checkedIn: toCheckedIn(ticket.checkedInAt, now),
  };
}

function toCheckedIn(checkedInAt: string | null, now: Date): CheckedIn | null {
  if (!checkedInAt) return null;
  const age = Math.abs(now.getTime() - Date.parse(checkedInAt));
  return { time: timeOf(checkedInAt), isRecent: age <= WELCOME_WINDOW_MILLIS };
}

// Drawn here so the library stays out of the browser. The app uses the same error correction.
function drawQr(payload: string): QrDrawing {
  const { size, data } = encode(payload, { ecc: "M", border: QR_MARGIN });
  const path = data
    .flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
  return { size, path };
}
