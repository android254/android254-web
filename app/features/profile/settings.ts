export const settingsPath = "/profile/settings";

export type Chapter = { id: string; name: string; city: string | null; kind: "CITY" | "ONLINE" };

export type NotificationSettings = {
  meetupReminders: boolean;
  events: boolean;
  savedSessions: boolean;
  rsvps: boolean;
};

type NotificationOption = {
  name: keyof NotificationSettings;
  title: string;
  description: string;
};

const forEveryone: readonly NotificationOption[] = [
  {
    name: "meetupReminders",
    title: "Meetup reminders",
    description: "For events you RSVP’d to.",
  },
  {
    name: "events",
    title: "Events",
    description: "New meetups, updates from organisers, waitlist spots and cancelled events.",
  },
  {
    name: "savedSessions",
    title: "Saved sessions",
    description: "5 minutes before a session you saved, and when it starts.",
  },
];

const forOrganisers: readonly NotificationOption[] = [
  {
    name: "rsvps",
    title: "New RSVPs",
    description: "How many people RSVP’d to your meetups, grouped so a busy day is only a few.",
  },
];

export const notificationOptions = (isOrganiser = false) =>
  isOrganiser ? [...forEveryone, ...forOrganisers] : forEveryone;

export type SettingsGroup = "notifications" | "chapter" | "blocked";

export type BlockedMember = { id: string; displayName: string; avatarUrl: string | null };

// What a PUT replaces. The API keeps `rsvps` as it was when it's left out.
export type NotificationsUpdate = Omit<NotificationSettings, "rsvps"> & { rsvps?: boolean };

// A switch that's off sends nothing, so `shown` tells it apart from one the member doesn't have.
export const readNotifications = (form: FormData): NotificationsUpdate => ({
  meetupReminders: form.get("meetupReminders") === "on",
  events: form.get("events") === "on",
  savedSessions: form.get("savedSessions") === "on",
  ...(String(form.get("shown")).split(" ").includes("rsvps") && {
    rsvps: form.get("rsvps") === "on",
  }),
});
