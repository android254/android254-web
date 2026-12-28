import { eventPath } from "~/features/meetup/meetup";
import { talkPath } from "~/features/speak/talk-steps";
import type { IconName } from "~/ui/icon";

export const notificationsPath = "/notifications";

// The backend can add types and targets, so both can be ones this site doesn't know.
type Target = { type: string; id?: string; eventId?: string };

export type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  target: Target;
};

export type NotificationRow = {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  category: string;
  icon: IconName;
  createdAt: string;
  age: string;
  // Where it leads. Null when that's nowhere on this site.
  to: string | null;
  isOnlyInApp: boolean;
};

export type NotificationGroup = { title: string; rows: NotificationRow[] };

type Category = { category: string; icon: IconName };

const events: Category = { category: "Events", icon: "event" };
const talks: Category = { category: "Talks", icon: "campaign" };
const community: Category = { category: "Community", icon: "groups" };

const categories: Record<string, Category> = {
  MEETUP_REMINDER: events,
  WAITLIST_PROMOTED: events,
  EVENT_CANCELLED: events,
  TALK_ACCEPTED: talks,
  MENTOR_ASSIGNED: { category: "Mentorship", icon: "school" },
};

// Remove one when its page lands.
const onlyInApp = ["MEMBER", "JOB", "TOPIC"];

function pathOf({ type, id, eventId }: Target): string | null {
  if (type === "EVENT" && id) return eventPath(id);
  if (type === "SESSION" && eventId) return eventPath(eventId);
  if (type === "TALK_SUBMISSION" && id) return talkPath(id);
  return null;
}

const HOUR_MILLIS = 3_600_000;
const DAY_MILLIS = 24 * HOUR_MILLIS;
const timeZone = "Africa/Nairobi";
const relative = new Intl.RelativeTimeFormat("en-US");
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" });
const dateFormat = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric" });

function ageOf(created: Date, now: Date): string {
  const millis = now.getTime() - created.getTime();
  if (millis < 60_000) return "Just now";
  if (millis < HOUR_MILLIS) return relative.format(-Math.floor(millis / 60_000), "minute");
  if (millis < DAY_MILLIS) return relative.format(-Math.floor(millis / HOUR_MILLIS), "hour");
  if (millis < 7 * DAY_MILLIS) return relative.format(-Math.floor(millis / DAY_MILLIS), "day");
  return dateFormat.format(created);
}

function groupOf(created: Date, now: Date): string {
  if (dayFormat.format(created) === dayFormat.format(now)) return "Today";
  return now.getTime() - created.getTime() < 7 * DAY_MILLIS ? "Earlier this week" : "Earlier";
}

// Expects them newest first, as the API sends them.
export function groupNotifications(
  notifications: readonly Notification[],
  now: Date,
): NotificationGroup[] {
  const groups: NotificationGroup[] = [];
  for (const { type, target, ...notification } of notifications) {
    const created = new Date(notification.createdAt);
    const title = groupOf(created, now);
    if (groups.at(-1)?.title !== title) groups.push({ title, rows: [] });
    groups.at(-1)?.rows.push({
      ...notification,
      ...(categories[type] ?? community),
      age: ageOf(created, now),
      to: pathOf(target),
      isOnlyInApp: onlyInApp.includes(target.type),
    });
  }
  return groups;
}
