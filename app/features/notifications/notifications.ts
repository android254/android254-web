import { ageOf } from "~/core/age";
import { jobPath } from "~/features/jobs/jobs";
import { eventPath } from "~/features/meetup/meetup";
import { memberPath } from "~/features/members/members";
import { agendaPath } from "~/features/organise/agenda";
import { ratePath } from "~/features/ratings/ratings";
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
  EVENT_ANNOUNCED: events,
  EVENT_UPDATE: events,
  RSVP_RECEIVED: events,
  RATE_MEETUP: events,
  SAVED_SESSION: events,
  TIME_ALERT: events,
  TALK_ACCEPTED: talks,
  MENTOR_ASSIGNED: { category: "Mentorship", icon: "school" },
};

// Remove one when its page lands.
const onlyInApp = ["TOPIC"];

function pathOf({ type, id, eventId }: Target): string | null {
  if (type === "EVENT" && id) return eventPath(id);
  if (type === "SESSION" && eventId) return eventPath(eventId);
  if (type === "RATING" && id) return ratePath(id);
  if (type === "RUN_DAY" && id) return agendaPath(id);
  if (type === "JOB" && id) return jobPath(id);
  if (type === "MEMBER" && id) return memberPath(id);
  if (type === "TALK_SUBMISSION" && id) return talkPath(id);
  return null;
}

const DAY_MILLIS = 86_400_000;
const timeZone = "Africa/Nairobi";
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" });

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
