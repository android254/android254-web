import type { MeetupSummary } from "./meetup";

// Dates are "2027-01-24" and months "2027-01", as in the page's address.
const NAIROBI_OFFSET_MILLIS = 3 * 3_600_000;
const DATE = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/;

export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// The day it is in Nairobi.
export const dateIn = (instant: string) =>
  new Date(Date.parse(instant) + NAIROBI_OFFSET_MILLIS).toISOString().slice(0, 10);

// The time it is there, such as "09:30".
export const timeIn = (instant: string) =>
  new Date(Date.parse(instant) + NAIROBI_OFFSET_MILLIS).toISOString().slice(11, 16);

type EventTimes = { startsAt: string; endsAt: string };

export function isEventDay({ startsAt, endsAt }: EventTimes, now: Date): boolean {
  const today = dateIn(now.toISOString());
  return dateIn(startsAt) <= today && today <= dateIn(endsAt);
}

// The other way round. Null when the date or time isn't a real one.
export function instantOf(date: string, time: string): string | null {
  const millis = DATE.test(date) ? Date.parse(`${date}T${time}:00+03:00`) : NaN;
  return Number.isNaN(millis) ? null : new Date(millis).toISOString();
}

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(date));

export const dayLabel = (date: string) =>
  format(date, { weekday: "long", month: "long", day: "numeric" });

export const monthLabel = (month: string) =>
  format(`${month}-01`, { month: "long", year: "numeric" });

const monthOf = (date: string) => date.slice(0, 7);

export const shortMonthLabel = (month: string) => format(`${month}-01`, { month: "short" });

// Such as "in 17 days".
export function leadUpTo(date: string, today: string): string {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

function monthAfter(month: string, steps: number): string {
  const [year = 0, number = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + steps)).toISOString().slice(0, 7);
}

export type CalendarDay = { date: string; events: MeetupSummary[] };

export type CalendarMonth = { month: string; eventCount: number; isInRange: boolean };

export type Calendar = {
  month: string;
  // Null when it's as far as the calendar goes.
  previous: string | null;
  next: string | null;
  // About the same month in the years around it.
  previousYear: string | null;
  nextYear: string | null;
  // Every month of the year, to pick one from.
  year: CalendarMonth[];
  isShowingYear: boolean;
  // The date of the next event that isn't cancelled.
  nextEvent: string | null;
  // Empty places before the 1st, so it's under its weekday.
  blanks: number;
  days: CalendarDay[];
  // Null when none is picked.
  selected: CalendarDay | null;
};

// `search` is the page's address, so anything can be in it.
export function calendarOf(
  meetups: readonly MeetupSummary[],
  search: URLSearchParams,
  today: string,
): Calendar {
  const eventsOn = (date: string) => meetups.filter(({ startsAt }) => dateIn(startsAt) === date);
  const dateAsked = search.get("date") ?? "";
  const monthAsked = search.get("month") ?? "";
  const picked = DATE.test(dateAsked) ? eventsOn(dateAsked) : [];
  const selected = picked.length > 0 ? { date: dateAsked, events: picked } : null;

  // It opens on the next event, not on one that was cancelled.
  const upcoming = meetups
    .filter(({ isOver, isCancelled }) => !isOver && !isCancelled)
    .map(({ startsAt }) => dateIn(startsAt))
    .sort();
  const nextEvent = upcoming[0] ?? null;

  // From the first event to a year from now, or to the last event when that's later.
  const eventMonths = meetups.map(({ startsAt }) => monthOf(dateIn(startsAt)));
  const months = [monthOf(today), monthAfter(monthOf(today), 12), ...eventMonths].sort();
  const [first = "", last = ""] = [months[0], months.at(-1)];
  const isInRange = (month: string) => month >= first && month <= last;
  const inRange = (month: string) => (month < first ? first : month > last ? last : month);
  const month =
    MONTH.test(monthAsked) && isInRange(monthAsked)
      ? monthAsked
      : monthOf(selected?.date ?? nextEvent ?? today);
  const length = new Date(Date.parse(`${monthAfter(month, 1)}-01`) - 1).getUTCDate();
  return {
    month,
    previous: month > first ? monthAfter(month, -1) : null,
    next: month < last ? monthAfter(month, 1) : null,
    previousYear: month.slice(0, 4) > first.slice(0, 4) ? inRange(monthAfter(month, -12)) : null,
    nextYear: month.slice(0, 4) < last.slice(0, 4) ? inRange(monthAfter(month, 12)) : null,
    year: Array.from({ length: 12 }, (_, index) => {
      const inYear = `${month.slice(0, 4)}-${String(index + 1).padStart(2, "0")}`;
      const eventCount = eventMonths.filter((eventMonth) => eventMonth === inYear).length;
      return { month: inYear, eventCount, isInRange: isInRange(inYear) };
    }),
    isShowingYear: search.get("view") === "year",
    nextEvent,
    blanks: new Date(`${month}-01`).getUTCDay(),
    days: Array.from({ length }, (_, index) => {
      const date = `${month}-${String(index + 1).padStart(2, "0")}`;
      return { date, events: eventsOn(date) };
    }),
    selected,
  };
}
