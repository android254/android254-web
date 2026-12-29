import type { MeetupSummary } from "./meetup";

// Dates are written on the server because a browser can format them differently.
const timeZone = "Africa/Nairobi";
const dateFormat = new Intl.DateTimeFormat("en-US", { timeZone, dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

export const dateOf = (instant: string) => dateFormat.format(new Date(instant));
export const timeOf = (instant: string) => timeFormat.format(new Date(instant));

export function dayOf(instant: string): MeetupSummary["day"] {
  const partOfDate = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone, ...options }).format(new Date(instant));
  return {
    month: partOfDate({ month: "short" }),
    date: partOfDate({ day: "numeric" }),
    weekday: partOfDate({ weekday: "short" }),
  };
}
