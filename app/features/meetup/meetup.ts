export const eventsPath = "/events";
export const eventPath = (id: string) => `${eventsPath}/${encodeURIComponent(id)}`;
export const eventSessionsPath = (id: string) => `${eventPath(id)}/sessions`;

export type MeetupSummary = {
  id: string;
  title: string;
  startsAt: string;
  date: string;
  time: string;
  day: { month: string; date: string; weekday: string };
  // Null when it's online.
  venue: string | null;
  // Null when there's no limit.
  seatsLeft: number | null;
  goingCount: number;
  sessionCount: number;
  isWorkshop: boolean;
  isCancelled: boolean;
  isOver: boolean;
};

export type MeetupTalk = { id: string; title: string; time: string; speakers: string[] };

// The next one, with what's on.
export type Meetup = MeetupSummary & { talks: MeetupTalk[]; isToday: boolean };

export type Speaker = { id: string; name: string; about: string; photoUrl: string | null };

export type Session = {
  id: string;
  title: string;
  description: string;
  isBreak: boolean;
  // Such as "Panel". Null for a talk.
  format: string | null;
  time: string;
  room: string | null;
  speakers: Speaker[];
  isLive: boolean;
};

export type MeetupDetails = MeetupSummary & {
  // It's today, or still on.
  isToday: boolean;
  chapter: string;
  description: string;
  // Null when it's as the meetup starts.
  doorsOpen: string | null;
  // Such as "9:30 AM – 1:00 PM EAT".
  hours: string;
  directions: string | null;
  mapUrl: string | null;
  // Only for members who are going.
  joinUrl: string | null;
  posterUrl: string | null;
  topics: { id: string; name: string }[];
  organisers: { id: string; name: string; photoUrl: string | null }[];
  sessions: Session[];
  sponsors: { name: string; url: string | null; isHost: boolean }[];
};

// Organisers don't RSVP to their own.
export type RsvpAnswer =
  { status: "going" } | { status: "organising" } | { status: "waitlisted"; position: number };

// "none" is a member who hasn't answered, or who cancelled.
export type Rsvp = { status: "none" } | RsvpAnswer;

export function seatsLabel(seatsLeft: number | null): string {
  if (seatsLeft === null) return "Free";
  if (seatsLeft === 0) return "Full";
  return `Free · ${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`;
}

export const sessionsLabel = (count: number) => `${count} ${count === 1 ? "session" : "sessions"}`;

export const goingLabel = (count: number) =>
  count === 0 ? "Be the first to go" : `${count} going`;
