import { dateIn, instantOf, timeIn } from "~/features/meetup/calendar";
import type { ManagedEvent, Wifi } from "./organise";

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 5_000;
export const TOPICS_MAX = 10;
export const VENUE_NAME_MAX = 120;
export const VENUE_ADDRESS_MAX = 300;
export const VENUE_DIRECTIONS_MAX = 500;
export const WIFI_NETWORK_MAX = 32;
export const WIFI_PASSWORD_MAX = 63;

const TITLE_MIN = 3;

// Picked in place of a venue's ID, to add another one.
export const NEW_VENUE = "new";

const textFields = [
  "title",
  "description",
  "chapterId",
  "date",
  "start",
  "end",
  "doors",
  "venueId",
  "venueName",
  "venueAddress",
  "venueDirections",
  "venueMapUrl",
  "wifiNetwork",
  "wifiPassword",
  "joinUrl",
  "capacity",
] as const;

type TextAnswer = (typeof textFields)[number];

export type MeetupAnswers = Record<TextAnswer, string> & {
  isOnline: boolean;
  topicIds: string[];
  organiserIds: string[];
};

export type MeetupField = TextAnswer | "topicIds" | "organiserIds" | "poster";
export type MeetupErrors = Partial<Record<MeetupField, string>>;

// What the API takes.
export type EventForm = {
  title: string;
  description: string;
  chapterId: string;
  startsAt: string;
  endsAt: string;
  doorsOpenAt: string | null;
  locationType: "IN_PERSON" | "ONLINE";
  venueId: string | null;
  newVenue: { name: string; address: string; directions: string; mapUrl: string } | null;
  joinUrl: string | null;
  // Two empty texts use the venue's own.
  wifi: Wifi | null;
  capacity: number | null;
  topicIds: string[];
  organiserIds: string[];
};

export function blankMeetup(chapterId: string, hasVenues: boolean): MeetupAnswers {
  const empty = Object.fromEntries(textFields.map((field) => [field, ""]));
  return {
    ...(empty as Record<TextAnswer, string>),
    chapterId,
    venueId: hasVenues ? "" : NEW_VENUE,
    isOnline: false,
    topicIds: [],
    organiserIds: [],
  };
}

export function answersOf(event: ManagedEvent): MeetupAnswers {
  const { location, startsAt, doorsOpenAt } = event;
  const blank = blankMeetup(event.chapterId, true);
  const wifi = location.type === "IN_PERSON" ? location.venue.wifi : null;
  return {
    ...blank,
    title: event.title,
    description: event.description,
    date: dateIn(startsAt),
    start: timeIn(startsAt),
    end: timeIn(event.endsAt),
    doors: doorsOpenAt === startsAt ? "" : timeIn(doorsOpenAt),
    isOnline: location.type === "ONLINE",
    venueId: location.type === "IN_PERSON" ? location.venue.id : "",
    wifiNetwork: wifi?.network ?? "",
    wifiPassword: wifi?.password ?? "",
    joinUrl: location.type === "ONLINE" ? (location.joinUrl ?? "") : "",
    capacity: event.capacity === null ? "" : String(event.capacity),
    topicIds: event.topics.map(({ id }) => id),
    organiserIds: event.organisers.map(({ id }) => id),
  };
}

// Everything but the date, which is always a new one.
export const copyOf = (event: ManagedEvent): MeetupAnswers => ({ ...answersOf(event), date: "" });

export function readMeetup(form: FormData): MeetupAnswers {
  const text = (name: string) => {
    const value = form.get(name);
    // Browsers send line breaks as two characters.
    return typeof value === "string" ? value.trim().replaceAll("\r\n", "\n") : "";
  };
  const all = (name: string) => form.getAll(name).filter((value) => typeof value === "string");
  const answers = Object.fromEntries(textFields.map((field) => [field, text(field)]));
  // The Wi-Fi that was filled in belongs to the venue before, so another venue brings its own.
  const isFilledIn = ["wifiNetwork", "wifiPassword"].every(
    (field) => text(field) === text(`${field}Before`),
  );
  if (isFilledIn && text("venueId") !== text("venueIdBefore")) {
    answers.wifiNetwork = "";
    answers.wifiPassword = "";
  }
  return {
    ...(answers as Record<TextAnswer, string>),
    isOnline: form.get("place") === "ONLINE",
    topicIds: all("topicIds"),
    organiserIds: all("organiserIds"),
  };
}

// The poster that was picked. A field without one sends an empty file.
export function readPoster(form: FormData): File | null {
  const poster = form.get("poster");
  return poster instanceof File && poster.size > 0 ? poster : null;
}

export const removesPoster = (form: FormData) => form.get("removePoster") === "on";

export function isMeetupChanged(saved: MeetupAnswers, form: FormData): boolean {
  if (readPoster(form) || removesPoster(form)) return true;
  const key = (answers: MeetupAnswers) =>
    JSON.stringify({
      ...answers,
      topicIds: [...answers.topicIds].sort(),
      organiserIds: [...answers.organiserIds].sort(),
    });
  return key(saved) !== key(readMeetup(form));
}

const isSecureUrl = (text: string) => URL.canParse(text) && text.startsWith("https://");

export function toEventForm(
  answers: MeetupAnswers,
): { ok: true; form: EventForm } | { ok: false; errors: MeetupErrors } {
  const { title, description, chapterId, date, start, end, doors, capacity, isOnline } = answers;
  const errors: MeetupErrors = {};
  if (title.length < TITLE_MIN) errors.title = `Use at least ${TITLE_MIN} characters`;
  if (title.length > TITLE_MAX) errors.title = `Use up to ${TITLE_MAX} characters`;
  if (!description) errors.description = "Say what it’s about";
  if (description.length > DESCRIPTION_MAX) errors.description = "Use up to 5,000 characters";
  if (!chapterId) errors.chapterId = "Pick a chapter";

  // A real date shows whether the times are the problem.
  if (!instantOf(date, "12:00")) errors.date = "Pick a date";
  const day = errors.date ? "2027-01-01" : date;
  const startsAt = instantOf(day, start);
  const endsAt = instantOf(day, end);
  const doorsOpenAt = doors ? instantOf(day, doors) : null;
  if (!startsAt) errors.start = "Pick a start time";
  if (!endsAt) errors.end = "Pick an end time";
  if (startsAt && endsAt && endsAt <= startsAt) errors.end = "It has to end after it starts";
  if (doors && !doorsOpenAt) errors.doors = "Pick a time";
  if (startsAt && doorsOpenAt && doorsOpenAt > startsAt) {
    errors.doors = "Doors can’t open after it starts";
  }
  if (capacity && !/^[1-9]\d{0,4}$/.test(capacity)) {
    errors.capacity = "Use a whole number, from 1 to 99,999";
  }

  const isNewVenue = !isOnline && answers.venueId === NEW_VENUE;
  if (isOnline && !isSecureUrl(answers.joinUrl)) {
    errors.joinUrl = "Add a link that starts with https://";
  }
  if (!isOnline && !answers.venueId) errors.venueId = "Pick a venue";
  if (isNewVenue) {
    if (!answers.venueName) errors.venueName = "Add the venue’s name";
    if (!answers.venueAddress) errors.venueAddress = "Add the venue’s address";
    if (answers.venueMapUrl && !isSecureUrl(answers.venueMapUrl)) {
      errors.venueMapUrl = "Add a link that starts with https://";
    }
  }
  const { wifiNetwork, wifiPassword } = answers;
  if (!isOnline) {
    if (wifiPassword && !wifiNetwork) errors.wifiNetwork = "Add the name, or clear the password";
    if (wifiNetwork && !wifiPassword) errors.wifiPassword = "Add the password, or clear the name";
    if (wifiNetwork.length > WIFI_NETWORK_MAX) {
      errors.wifiNetwork = `Use up to ${WIFI_NETWORK_MAX} characters`;
    }
    if (wifiPassword.length > WIFI_PASSWORD_MAX) {
      errors.wifiPassword = `Use up to ${WIFI_PASSWORD_MAX} characters`;
    }
  }
  if (answers.topicIds.length > TOPICS_MAX) errors.topicIds = `Pick up to ${TOPICS_MAX} topics`;

  if (Object.keys(errors).length > 0 || !startsAt || !endsAt) return { ok: false, errors };
  return {
    ok: true,
    form: {
      title,
      description,
      chapterId,
      startsAt,
      endsAt,
      doorsOpenAt,
      locationType: isOnline ? "ONLINE" : "IN_PERSON",
      venueId: isOnline || isNewVenue ? null : answers.venueId,
      newVenue: isNewVenue
        ? {
            name: answers.venueName,
            address: answers.venueAddress,
            directions: answers.venueDirections,
            mapUrl: answers.venueMapUrl,
          }
        : null,
      joinUrl: isOnline ? answers.joinUrl : null,
      wifi: isOnline ? null : { network: wifiNetwork, password: wifiPassword },
      capacity: capacity ? Number(capacity) : null,
      topicIds: answers.topicIds,
      organiserIds: answers.organiserIds,
    },
  };
}

// What to say when the API refuses a field that looked right here.
const refused: Record<string, MeetupErrors> = {
  title: { title: "Use a different title" },
  description: { description: "Use a shorter description" },
  chapterId: { chapterId: "Pick a chapter" },
  startsAt: { date: "Pick a date and time that haven’t passed" },
  endsAt: { end: "It has to end after it starts" },
  doorsOpenAt: { doors: "Doors can’t open after it starts" },
  capacity: { capacity: "More people than that are already going" },
  venueId: { venueId: "Pick a venue" },
  venueName: { venueName: "Use a different name" },
  venueAddress: { venueAddress: "Use a different address" },
  venueMapUrl: { venueMapUrl: "Use a different link" },
  joinUrl: { joinUrl: "Use a different link" },
  wifiNetwork: { wifiNetwork: "Use a different name" },
  wifiPassword: { wifiPassword: "Use a different password" },
  topicIds: { topicIds: "Pick topics from the list" },
  organiserIds: { organiserIds: "Someone here isn’t an organiser any more" },
  poster: { poster: "Use a JPG, PNG or WebP picture of up to 2 MB" },
};

export const errorsFor = (field: string | null): MeetupErrors | undefined => refused[field ?? ""];
