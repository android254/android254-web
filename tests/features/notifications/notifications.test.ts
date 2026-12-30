import { describe, expect, it } from "vitest";
import { groupNotifications, type Notification } from "~/features/notifications/notifications";

const now = new Date("2027-01-10T09:00:00Z");

const notification = (changes: Partial<Notification> = {}): Notification => ({
  id: "n1",
  type: "MEETUP_REMINDER",
  title: "Meetup in 3 days",
  body: "January Meetup",
  createdAt: "2027-01-10T07:00:00Z",
  isRead: false,
  target: { type: "EVENT", id: "evt" },
  ...changes,
});
const only = (changes: Partial<Notification>) => {
  const [group] = groupNotifications([notification(changes)], now);
  return { group: group?.title, ...group?.rows[0] };
};

describe("notifications", () => {
  it.each([
    ["2027-01-10T08:59:30Z", "Today", "Just now"],
    ["2027-01-10T08:59:00Z", "Today", "1 minute ago"],
    ["2027-01-10T07:00:00Z", "Today", "2 hours ago"],
    // Midnight in Nairobi, then the minute before it.
    ["2027-01-09T21:00:00Z", "Today", "12 hours ago"],
    ["2027-01-09T20:59:00Z", "Earlier this week", "12 hours ago"],
    ["2027-01-04T09:00:00Z", "Earlier this week", "6 days ago"],
    ["2027-01-03T09:00:00Z", "Earlier", "Jan 3"],
    // The phone's or server's clock can be slightly behind.
    ["2027-01-10T09:00:05Z", "Today", "Just now"],
  ])("puts %s under %s, as %s", (createdAt, group, age) => {
    expect(only({ createdAt })).toMatchObject({ group, age });
  });

  it("keeps the order, with one heading for each group", () => {
    const groups = groupNotifications(
      [
        notification({ id: "a" }),
        notification({ id: "b" }),
        notification({ id: "c", createdAt: "2027-01-08T07:00:00Z" }),
      ],
      now,
    );
    expect(groups.map(({ title, rows }) => [title, rows.map(({ id }) => id)])).toEqual([
      ["Today", ["a", "b"]],
      ["Earlier this week", ["c"]],
    ]);
  });

  it.each([
    [{ type: "EVENT", id: "evt" }, "/events/evt", false],
    [{ type: "SESSION", eventId: "evt", sessionId: "s1" }, "/events/evt", false],
    [{ type: "RATING", id: "evt" }, "/events/evt/rate", false],
    [{ type: "TALK_SUBMISSION", id: "t1" }, "/speak/talks?talk=t1", false],
    [{ type: "MEMBER", id: "m1" }, "/members/m1", false],
    [{ type: "JOB", id: "j1" }, "/jobs/j1", false],
    [{ type: "TOPIC", id: "top_kmp" }, null, true],
    [{ type: "NONE" }, null, false],
    [{ type: "SOMETHING_NEW", id: "x" }, null, false],
  ])("leads from %j to %s", (target, to, isOnlyInApp) => {
    expect(only({ target })).toMatchObject({ to, isOnlyInApp });
  });

  it.each(["RSVP_RECEIVED", "RATE_MEETUP"])("puts %s with the events", (type) => {
    expect(only({ type })).toMatchObject({ category: "Events", icon: "event" });
  });

  it("shows a type it doesn't know", () => {
    expect(only({ type: "SOMETHING_NEW" })).toMatchObject({ category: "Community" });
  });
});
