import type { Meetup, MeetupDetails, MeetupSummary } from "~/features/meetup/meetup";

export const summary: MeetupSummary = {
  id: "evt",
  title: "January meetup",
  startsAt: "2027-01-24T06:30:00.000Z",
  date: "24 Jan 2027",
  time: "9:30 AM EAT",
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
  isToday: false,
  talks: ["1", "2"].map((id) => ({
    id,
    title: `Talk ${id}`,
    time: "9:45 AM",
    speakers: ["Wanjiru Kamau", "Otieno Were"],
  })),
};

export const details: MeetupDetails = {
  ...summary,
  isToday: false,
  chapter: "Nairobi",
  description: "Talks, and time to talk over tea.",
  doorsOpen: "9:00 AM",
  hours: "9:30 AM – 1:00 PM EAT",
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
      time: "9:45 – 10:30 AM",
      room: "Hall A",
      isLive: false,
      speakers: [
        { id: "spk", name: "Wanjiru Kamau", about: "Android lead, Safaricom", photoUrl: null },
      ],
    },
  ],
  sponsors: [{ name: "Kasha Health", url: null, isHost: true }],
};
