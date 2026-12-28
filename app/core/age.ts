const HOUR_MILLIS = 3_600_000;
const DAY_MILLIS = 24 * HOUR_MILLIS;
const relative = new Intl.RelativeTimeFormat("en-US");
const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Nairobi",
  month: "short",
  day: "numeric",
});

// Such as "2 hours ago", or the date after a week.
export function ageOf(created: Date, now: Date): string {
  const millis = now.getTime() - created.getTime();
  if (millis < 60_000) return "Just now";
  if (millis < HOUR_MILLIS) return relative.format(-Math.floor(millis / 60_000), "minute");
  if (millis < DAY_MILLIS) return relative.format(-Math.floor(millis / HOUR_MILLIS), "hour");
  if (millis < 7 * DAY_MILLIS) return relative.format(-Math.floor(millis / DAY_MILLIS), "day");
  return dateFormat.format(created);
}
