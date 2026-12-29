import type { MeetupSummary } from "./meetup";

// Dates are written on the server because a browser can format them differently.
const timeZone = "Africa/Nairobi";
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "numeric",
  minute: "2-digit",
});

const partOf = (instant: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone, ...options }).format(new Date(instant));

export const timeOf = (instant: string) => timeFormat.format(new Date(instant));

// Says AM or PM once when both times share it, as in "9:15 – 9:45 AM".
export function hoursOf(start: string, end: string): string {
  const [starts, ends] = [timeOf(start), timeOf(end)];
  const isSameHalf = starts.slice(-2) === ends.slice(-2);
  return `${isSameHalf ? starts.slice(0, -3) : starts} – ${ends}`;
}

export const dayOf = (instant: string): MeetupSummary["day"] => ({
  month: partOf(instant, { month: "short" }),
  date: partOf(instant, { day: "numeric" }),
  weekday: partOf(instant, { weekday: "short" }),
});

export function dateOf(instant: string): string {
  const { date, month } = dayOf(instant);
  return `${date} ${month} ${partOf(instant, { year: "numeric" })}`;
}
