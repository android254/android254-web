import type { SessionPhase } from "~/features/meetup/session-phase";
import { managePath } from "./organise";

export const agendaPath = (id: string) => `${managePath(id)}/agenda`;
export const latestAgendaPath = (id: string) => `${agendaPath(id)}/latest`;
export const newSessionPath = (id: string) => `${agendaPath(id)}/new-session`;
export const newBreakPath = (id: string) => `${agendaPath(id)}/new-break`;
export const agendaItemPath = (id: string, itemId: string) =>
  `${agendaPath(id)}/${encodeURIComponent(itemId)}`;
export const timesPath = (id: string, itemId: string) => `${agendaItemPath(id, itemId)}/times`;
export const startPath = (id: string, itemId: string) => `${agendaItemPath(id, itemId)}/start`;

export type SessionFormat = "TALK" | "PANEL" | "WORKSHOP" | "LIGHTNING" | "BREAK";

// A session or a break, as the API sends it.
export type ApiSession = {
  id: string;
  title: string;
  description: string;
  format: SessionFormat;
  startsAt: string;
  endsAt: string;
  stage: SessionPhase | null;
  room: string | null;
  speakers: { id: string; name: string }[];
};

export type AgendaItem = {
  id: string;
  title: string;
  isBreak: boolean;
  // Such as "9:15 – 9:45 AM".
  time: string;
  // Its kind, room and speakers. Empty for a break.
  details: string;
  // "planned" is one whose time has come, but that no organiser has started.
  live: "started" | "planned" | null;
  isNext: boolean;
  // What it swaps places with. Null when it can't move that way.
  above: string | null;
  below: string | null;
  canEdit: boolean;
  canStart: boolean;
  canChangeTimes: boolean;
};

export type Agenda = {
  meetup: { id: string; title: string };
  items: AgendaItem[];
  // False once the meetup is over or cancelled.
  isOpen: boolean;
  // Only the meetup's own organisers can change it.
  canRun: boolean;
  // It's the day, so sessions can be started.
  isRunning: boolean;
  // An organiser started something, so the planned times don't decide.
  isPicked: boolean;
};

export const formatLabels: Record<Exclude<SessionFormat, "BREAK">, string> = {
  TALK: "Talk",
  PANEL: "Panel",
  WORKSHOP: "Workshop",
  LIGHTNING: "Lightning talk",
};

export type AgendaProblem = "failed" | "signedOut" | "changed";

export type AgendaResult = { done: true } | { problem: AgendaProblem };

// What new times would do, before they're saved.
export type TimesPreview = {
  changes: { id: string; title: string; before: string; after: string }[];
  // Such as "1:15 PM", when the meetup would end later than planned.
  meetupEnds: string | null;
};
