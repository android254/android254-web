import type { MeetupSummary } from "~/features/meetup/meetup";
import type { Topic } from "~/features/topics/topics";

export const organisePath = "/organise";
export const newMeetupPath = `${organisePath}/new`;
export const findSpeakersPath = `${organisePath}/speakers`;
export const managePath = (id: string) => `${organisePath}/${encodeURIComponent(id)}`;
export const editMeetupPath = (id: string) => `${managePath(id)}/edit`;
export const copyMeetupPath = (id: string) =>
  `${newMeetupPath}?${new URLSearchParams({ from: id })}`;

export type Organiser = { id: string; displayName: string; avatarUrl: string | null };

export type Venue = {
  id: string;
  name: string;
  address: string;
  directions: string | null;
  mapUrl: string | null;
};

export type Wifi = { network: string; password: string };

// As the API sends it.
export type ManagedEvent = {
  id: string;
  chapterId: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  doorsOpenAt: string;
  location:
    | { type: "IN_PERSON"; venue: Venue & { wifi: Wifi | null } }
    | { type: "ONLINE"; joinUrl: string | null };
  capacity: number | null;
  goingCount: number;
  status: "DRAFT" | "SCHEDULED" | "CANCELLED";
  coverImageUrl: string | null;
  topics: Topic[];
  organisers: Organiser[];
  announcedAt: string | null;
  // Whether they're one of its own organisers, who alone can change the agenda and send updates.
  canRun: boolean;
};

export type Stage = "draft" | "upcoming" | "past" | "cancelled";

export type ManagedMeetup = {
  id: string;
  title: string;
  description: string;
  stage: Stage;
  startsAt: string;
  // Such as "Sat 24 Jan 2027".
  date: string;
  // Such as "9:30 AM – 1:00 PM EAT".
  time: string;
  // Such as "9:30 AM EAT".
  starts: string;
  day: MeetupSummary["day"];
  // Null when it's online.
  venue: string | null;
  venueName: string | null;
  capacity: number | null;
  goingCount: number;
  posterUrl: string | null;
  topics: Topic[];
  organisers: Organiser[];
  isAnnounced: boolean;
  isToday: boolean;
  canRun: boolean;
};

export const stageLabels: Record<Stage, string> = {
  draft: "Draft",
  upcoming: "Published",
  past: "Ended",
  cancelled: "Cancelled",
};

export function seatsTaken({ goingCount, capacity }: ManagedMeetup): string {
  return capacity === null ? `${goingCount} going` : `${goingCount} of ${capacity} seats taken`;
}

// What the organiser asked for on the meetup's page.
export const meetupActions = ["publish", "announce", "cancel", "remove"] as const;
export type MeetupAction = (typeof meetupActions)[number];

export type MeetupActionResult = {
  action?: MeetupAction;
  problem: "failed" | "signedOut" | "refused";
};
