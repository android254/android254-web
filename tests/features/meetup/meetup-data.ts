import type { Meetup, MeetupDetails, MeetupSummary } from "~/features/meetup/meetup";

export const summary: MeetupSummary = {
  id: "evt",
  title: "January meetup",
  startsAt: "2027-01-24T06:30:00.000Z",
  date: "Jan 24, 2027",
  time: "09:30 AM EAT",
  day: { month: "Jan", date: "24", weekday: "Sun" },
  venue: "iHub Nairobi, Senteu Plaza",
  seatsLeft: 38,
  goingCount: 42,
  sessionCount: 4,
  isWorkshop: false,
  isCancelled: false,
  isOver: false,
};

export const january: Meetup = {
  ...summary,
  talks: ["1", "2"].map((id) => ({
    id,
    title: `Talk ${id}`,
    time: "09:45 AM",
    speakers: ["Wanjiru Kamau", "Otieno Were"],
  })),
};

export const details: MeetupDetails = {
  ...summary,
  chapter: "Nairobi",
  description: "Talks, and time to talk over tea.",
  doorsOpen: "09:00 AM",
  ends: "01:00 PM",
  directions: "Bring an ID.",
  mapUrl: null,
  joinUrl: null,
  posterUrl: null,
  topics: [{ id: "top_compose", name: "Jetpack Compose" }],
  organisers: [{ id: "njeri", name: "Njeri Mwangi", photoUrl: null }],
  sessions: [
    {
      id: "ses",
      title: "Ktor in anger",
      description: "What broke, and why.",
      isBreak: false,
      format: "Panel",
      time: "09:45 AM – 10:30 AM",
      room: "Hall A",
      speakers: [{ id: "spk", name: "Wanjiru Kamau", about: "Android lead, Safaricom" }],
    },
  ],
  sponsors: [{ name: "Kasha Health", url: null, isHost: true }],
};
