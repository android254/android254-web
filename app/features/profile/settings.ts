export const settingsPath = "/profile/settings";

export type Chapter = { id: string; name: string; city: string | null; kind: "CITY" | "ONLINE" };

export type NotificationSettings = {
  meetupReminders: boolean;
  events: boolean;
  savedSessions: boolean;
};

export const notificationOptions: readonly {
  name: keyof NotificationSettings;
  title: string;
  description: string;
}[] = [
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

export type SettingsGroup = "notifications" | "chapter" | "blocked";

export type BlockedMember = { id: string; displayName: string; avatarUrl: string | null };

export const readNotifications = (form: FormData): NotificationSettings => ({
  meetupReminders: form.get("meetupReminders") === "on",
  events: form.get("events") === "on",
  savedSessions: form.get("savedSessions") === "on",
});
