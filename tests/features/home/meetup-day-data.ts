import type { MeetupDay } from "~/features/home/meetup-day";

export const day = (changes: Partial<MeetupDay> = {}): MeetupDay => ({
  eventId: "evt",
  title: "January meetup",
  doorsOpen: "8:30 AM",
  update: null,
  ticket: {
    eventId: "evt",
    eventTitle: "January meetup",
    startsAt: "2027-01-23T06:00:00Z",
    endsAt: "2027-01-23T09:00:00Z",
    when: "Sat 23 Jan, 9:00 AM",
    day: "Today",
    attendeeName: "Zawadi Otieno",
    entry: "General admission",
    shortCode: "AB12CD",
    qr: { size: 1, path: "M0 0h1v1h-1z" },
    checkedIn: null,
  },
  now: { id: "a", title: "Ktor in anger", time: "9:15 – 9:45 AM", details: "Wanjiru Kamau" },
  next: { id: "b", title: "Tea break", time: "9:45 – 10:00 AM", details: "" },
  venue: {
    name: "iHub Nairobi",
    address: "Senteu Plaza",
    directions: "Bring an ID.",
    mapUrl: "https://maps.example/ihub",
    wifi: { network: "Android254", password: "compose2027" },
  },
  host: { name: "Kasha Health", url: null },
  ...changes,
});
