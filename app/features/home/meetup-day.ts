import { eventPath } from "~/features/meetup/meetup";
import type { Update } from "~/features/updates/updates";
import type { Ticket } from "~/features/ticket/ticket";

// What an open home page asks for again during the day.
export const meetupDayPath = (eventId: string) => `${eventPath(eventId)}/day`;

export type DaySession = {
  id: string;
  title: string;
  // Such as "9:15 – 9:45 AM".
  time: string;
  // Speakers and room, or nothing for a break.
  details: string;
};

// The day of a meetup, for someone who's going or who organises it.
export type MeetupDay = {
  eventId: string;
  title: string;
  doorsOpen: string;
  // The newest one from its organisers.
  update: Update | null;
  ticket: Ticket;
  now: DaySession | null;
  next: DaySession | null;
  venue: {
    name: string;
    address: string;
    directions: string | null;
    mapUrl: string | null;
    wifi: { network: string; password: string } | null;
  };
  host: { name: string; url: string | null } | null;
};
