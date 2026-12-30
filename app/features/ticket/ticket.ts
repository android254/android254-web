import { eventPath } from "~/features/meetup/meetup";

export const ticketPath = (eventId: string) => `${eventPath(eventId)}/ticket`;
export const checkInPath = (eventId: string) => `${ticketPath(eventId)}/check-in`;

export type CheckedIn = {
  // Such as "9:41 AM".
  time: string;
  // Within the last two minutes, so the welcome isn't shown long after.
  isRecent: boolean;
};

export type Ticket = {
  eventId: string;
  eventTitle: string;
  startsAt: string;
  endsAt: string;
  // Such as "Sat 23 Jan, 9:00 AM".
  when: string;
  // Such as "Sat 23 Jan", or "Today".
  day: string;
  attendeeName: string;
  // Such as "General admission".
  entry: string;
  shortCode: string;
  qr: QrDrawing;
  checkedIn: CheckedIn | null;
};

// An SVG path of the dark squares, in a drawing `size` squares wide with its white margin.
export type QrDrawing = { size: number; path: string };

const entries: Record<string, string> = {
  SPEAKER: "Speaker",
  ORGANISER: "Organiser",
  SPONSOR: "Sponsor",
  VOLUNTEER: "Volunteer",
};

export const entryOf = (entryType: string) => entries[entryType] ?? "General admission";
