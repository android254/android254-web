import { dateIn, instantOf, timeIn } from "~/features/meetup/calendar";
import type { ApiSession, SessionFormat } from "./agenda";
import type { ManagedEvent } from "./organise";

export const SESSION_TITLE_MAX = 120;
export const SESSION_DESCRIPTION_MAX = 5_000;
export const ROOM_MAX = 60;
export const SPEAKERS_MAX = 10;
export const SPEAKER_NAME_MAX = 80;
export const SHORTEST_MINUTES = 5;

const TITLE_MIN = 3;
const USUAL_MINUTES = 30;
const LONGEST_BREAK_MINUTES = 180;
const BREAK_LENGTHS = [5, 10, 15, 20, 30, 45, 60, 90];

const MINUTE_MILLIS = 60_000;

// Someone already listed as a speaker, a member, or anyone else by name.
export type PickedSpeaker = {
  kind: "speakerId" | "memberId" | "name";
  value: string;
  name: string;
};

export type SessionAnswers = {
  title: string;
  description: string;
  format: string;
  start: string;
  end: string;
  room: string;
  speakers: PickedSpeaker[];
};

export type SessionField = keyof SessionAnswers;
export type SessionErrors = Partial<Record<SessionField, string>>;

// What the API takes.
export type SessionForm = {
  title: string;
  description: string;
  format: string;
  startsAt: string;
  endsAt: string;
  room: string | null;
  speakers: Record<string, string>[];
};

export type BreakForm = { title: string; minutes: number; after?: string };

type MeetupTimes = Pick<ManagedEvent, "startsAt" | "endsAt" | "doorsOpenAt">;

const minutesAfter = (instant: string, minutes: number) =>
  new Date(Date.parse(instant) + minutes * MINUTE_MILLIS).toISOString();

const minutesBetween = (start: string, end: string) =>
  (Date.parse(end) - Date.parse(start)) / MINUTE_MILLIS;

// Starts when the last one ends, for half an hour.
export function blankSession(event: MeetupTimes, sessions: readonly ApiSession[]): SessionAnswers {
  const startsAt = sessions.at(-1)?.endsAt ?? event.startsAt;
  const usual = minutesAfter(startsAt, USUAL_MINUTES);
  const isTooLate = Date.parse(usual) > Date.parse(event.endsAt);
  return {
    title: "",
    description: "",
    format: "TALK",
    start: timeIn(startsAt),
    end: timeIn(isTooLate ? event.endsAt : usual),
    room: sessions.findLast(({ room }) => room)?.room ?? "",
    speakers: [],
  };
}

export const answersOfSession = (session: ApiSession): SessionAnswers => ({
  title: session.title,
  description: session.description,
  format: session.format,
  start: timeIn(session.startsAt),
  end: timeIn(session.endsAt),
  room: session.room ?? "",
  speakers: session.speakers.map(({ id, name }) => ({ kind: "speakerId", value: id, name })),
});

const textOf = (form: FormData, name: string) => {
  const value = form.get(name);
  // Browsers send line breaks as two characters.
  return typeof value === "string" ? value.trim().replaceAll("\r\n", "\n") : "";
};

export const writeSpeaker = ({ kind, value, name }: PickedSpeaker) =>
  new URLSearchParams({ [kind]: value, label: name }).toString();

function readSpeaker(text: string): PickedSpeaker | null {
  const params = new URLSearchParams(text);
  for (const kind of ["speakerId", "memberId", "name"] as const) {
    const value = params.get(kind);
    if (value) return { kind, value, name: params.get("label") ?? value };
  }
  return null;
}

export function readSession(form: FormData): SessionAnswers {
  const speakers = form
    .getAll("speaker")
    .flatMap((value) => (typeof value === "string" ? (readSpeaker(value) ?? []) : []));
  // A name that was typed but not added yet, which is also how it works without scripts.
  const typed = textOf(form, "speakerName");
  if (typed) speakers.push({ kind: "name", value: typed, name: typed });
  return {
    title: textOf(form, "title"),
    description: textOf(form, "description"),
    format: textOf(form, "format"),
    start: textOf(form, "start"),
    end: textOf(form, "end"),
    room: textOf(form, "room"),
    speakers,
  };
}

export const isSessionChanged = (saved: SessionAnswers, form: FormData) =>
  JSON.stringify(saved) !== JSON.stringify(readSession(form));

const formats: readonly string[] = [
  "TALK",
  "PANEL",
  "WORKSHOP",
  "LIGHTNING",
] satisfies SessionFormat[];

const isDuring = (event: MeetupTimes, startsAt: string, endsAt: string) =>
  Date.parse(startsAt) >= Date.parse(event.doorsOpenAt) &&
  Date.parse(endsAt) <= Date.parse(event.endsAt);

// `day` is the session's own, such as "2027-01-24".
export function toSessionForm(
  answers: SessionAnswers,
  event: MeetupTimes,
  day = dateIn(event.startsAt),
): { ok: true; form: SessionForm } | { ok: false; errors: SessionErrors } {
  const { title, description, format, room, speakers } = answers;
  const errors: SessionErrors = {};
  if (title.length < TITLE_MIN) errors.title = `Use at least ${TITLE_MIN} characters`;
  if (title.length > SESSION_TITLE_MAX) errors.title = `Use up to ${SESSION_TITLE_MAX} characters`;
  if (description.length > SESSION_DESCRIPTION_MAX)
    errors.description = "Use up to 5,000 characters";
  if (!formats.includes(format)) errors.format = "Pick what kind of session it is";
  if (room.length > ROOM_MAX) errors.room = `Use up to ${ROOM_MAX} characters`;
  if (speakers.length > SPEAKERS_MAX) errors.speakers = `Add up to ${SPEAKERS_MAX} speakers`;
  if (speakers.some(({ kind, value }) => kind === "name" && value.length > SPEAKER_NAME_MAX)) {
    errors.speakers = `Use a name of up to ${SPEAKER_NAME_MAX} characters`;
  }

  const startsAt = instantOf(day, answers.start);
  const endsAt = instantOf(day, answers.end);
  if (!startsAt) errors.start = "Pick a start time";
  if (!endsAt) errors.end = "Pick an end time";
  if (startsAt && endsAt) {
    if (minutesBetween(startsAt, endsAt) < SHORTEST_MINUTES) errors.end = tooShort;
    else if (!isDuring(event, startsAt, endsAt))
      errors.start = "Pick a time while the meetup is on";
  }
  if (Object.keys(errors).length > 0 || !startsAt || !endsAt) return { ok: false, errors };
  return {
    ok: true,
    form: {
      title,
      description,
      format,
      startsAt,
      endsAt,
      room: room || null,
      speakers: speakers.map(({ kind, value }) => ({ [kind]: value })),
    },
  };
}

export const tooShort = `It has to last at least ${SHORTEST_MINUTES} minutes`;

// What to say when the API refuses a field that looked right here.
const refused: Record<string, SessionErrors> = {
  title: { title: "Use a different title" },
  description: { description: "Use a shorter description" },
  format: { format: "Pick what kind of session it is" },
  startsAt: { start: "Pick a time while the meetup is on" },
  endsAt: { end: "Pick a time while the meetup is on" },
  room: { room: "Use a shorter room name" },
  speakers: { speakers: "Someone here can’t be added any more. Remove them and try again." },
};

export const sessionErrorsFor = (field: string | null): SessionErrors | undefined =>
  refused[field ?? ""];

// The one that's on at the same time.
export const clashWith = (
  { startsAt, endsAt }: Pick<SessionForm, "startsAt" | "endsAt">,
  sessions: readonly ApiSession[],
  exceptId?: string,
) =>
  sessions.find(
    (other) =>
      other.id !== exceptId &&
      Date.parse(other.startsAt) < Date.parse(endsAt) &&
      Date.parse(other.endsAt) > Date.parse(startsAt),
  );

export type BreakAnswers = { title: string; minutes: string; after: string };
export type BreakErrors = Partial<Record<keyof BreakAnswers, string>>;

// Picked in place of a session, for a break that comes first.
export const BEFORE_EVERYTHING = "start";

export const answersOfBreak = ({ title, startsAt, endsAt }: ApiSession): BreakAnswers => ({
  title,
  minutes: String(minutesBetween(startsAt, endsAt)),
  after: "",
});

// With the length it has now, which can be any after its times were changed.
export const breakLengths = (minutes: string): number[] =>
  [...new Set([...BREAK_LENGTHS, Number(minutes)])].sort((a, b) => a - b);

export const readBreak = (form: FormData): BreakAnswers => ({
  title: textOf(form, "title"),
  minutes: textOf(form, "minutes"),
  after: textOf(form, "after"),
});

export function toBreakForm(
  answers: BreakAnswers,
): { ok: true; form: BreakForm } | { ok: false; errors: BreakErrors } {
  const { title, after } = answers;
  const minutes = Number(answers.minutes);
  const errors: BreakErrors = {};
  if (title.length < TITLE_MIN) errors.title = `Use at least ${TITLE_MIN} characters`;
  if (title.length > SESSION_TITLE_MAX) errors.title = `Use up to ${SESSION_TITLE_MAX} characters`;
  const isLength = Number.isInteger(minutes) && minutes >= SHORTEST_MINUTES;
  if (!isLength || minutes > LONGEST_BREAK_MINUTES) errors.minutes = "Pick how long it lasts";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const follows = after && after !== BEFORE_EVERYTHING ? { after } : {};
  return { ok: true, form: { title, minutes, ...follows } };
}

export type TimesAnswers = {
  start: string;
  end: string;
  // The times the organiser was looking at, so a change by someone else is noticed.
  previousStartsAt: string;
  previousEndsAt: string;
  moveLater: boolean;
};

export type TimesErrors = { start?: string; end?: string };

export const readTimes = (form: FormData): TimesAnswers => ({
  start: textOf(form, "start"),
  end: textOf(form, "end"),
  previousStartsAt: textOf(form, "previousStartsAt"),
  previousEndsAt: textOf(form, "previousEndsAt"),
  moveLater: form.get("moveLater") === "on",
});

export function toNewTimes(answers: TimesAnswers) {
  const { previousStartsAt, previousEndsAt, moveLater } = answers;
  const errors: TimesErrors = {};
  if (Number.isNaN(Date.parse(previousStartsAt)) || Number.isNaN(Date.parse(previousEndsAt))) {
    return { ok: false as const, errors: { end: "Load the page again" } };
  }
  const day = dateIn(previousStartsAt);
  const startsAt = instantOf(day, answers.start);
  const endsAt = instantOf(day, answers.end);
  if (!startsAt) errors.start = "Pick a start time";
  if (!endsAt) errors.end = "Pick an end time";
  if (startsAt && endsAt && minutesBetween(startsAt, endsAt) < SHORTEST_MINUTES) {
    errors.end = tooShort;
  }
  if (errors.start || errors.end || !startsAt || !endsAt) return { ok: false as const, errors };
  return {
    ok: true as const,
    times: { startsAt, endsAt, previousStartsAt, previousEndsAt, moveLater },
  };
}

// The start moves the whole session. Both are such as "09:30".
export function endAfterMove(oldStart: string, newStart: string, end: string): string {
  const [from, to] = [oldStart, newStart].map((time) => instantOf("2027-01-01", time));
  const endsAt = instantOf("2027-01-01", end);
  if (!from || !to || !endsAt) return end;
  return timeIn(minutesAfter(endsAt, minutesBetween(from, to)));
}

export function endLater(end: string, minutes: number): string {
  const endsAt = instantOf("2027-01-01", end);
  return endsAt ? timeIn(minutesAfter(endsAt, minutes)) : end;
}
