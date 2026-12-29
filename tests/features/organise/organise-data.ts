import type { ManagedEvent, ManagedMeetup } from "~/features/organise/organise";

export const venue = {
  id: "ven_ihub",
  name: "iHub Nairobi",
  address: "Senteu Plaza",
  directions: null,
  mapUrl: null,
};

export const event = (changes: Partial<ManagedEvent> = {}): ManagedEvent => ({
  id: "evt",
  chapterId: "chp_nairobi",
  title: "Compose night",
  description: "An evening of Compose.",
  startsAt: "2099-02-20T06:00:00Z",
  endsAt: "2099-02-20T10:00:00Z",
  doorsOpenAt: "2099-02-20T05:30:00Z",
  location: { type: "IN_PERSON", venue },
  capacity: 80,
  goingCount: 0,
  status: "DRAFT",
  coverImageUrl: "https://api.test/poster.jpg",
  topics: [{ id: "top_compose", name: "Jetpack Compose" }],
  organisers: [
    { id: "njeri", displayName: "Njeri Mwangi", avatarUrl: null },
    { id: "amani", displayName: "Amani Kimani", avatarUrl: null },
  ],
  announcedAt: null,
  ...changes,
});

export const meetup = (changes: Partial<ManagedMeetup> = {}): ManagedMeetup => ({
  id: "evt",
  title: "Compose night",
  description: "An evening of Compose.",
  stage: "draft",
  startsAt: "2099-02-20T06:00:00Z",
  date: "Fri 20 Feb 2099",
  time: "9:00 AM – 1:00 PM EAT",
  starts: "9:00 AM EAT",
  day: { month: "Feb", date: "20", weekday: "Fri" },
  venue: "iHub Nairobi, Senteu Plaza",
  venueName: "iHub Nairobi",
  capacity: 80,
  goingCount: 0,
  posterUrl: null,
  topics: [{ id: "top_compose", name: "Jetpack Compose" }],
  organisers: [{ id: "njeri", displayName: "Njeri Mwangi", avatarUrl: null }],
  isAnnounced: false,
  ...changes,
});

// What the form sends for the event above.
export function filledForm(changes: Record<string, string | string[] | Blob> = {}): FormData {
  const form = new FormData();
  const fields: Record<string, string | string[] | Blob> = {
    intent: "save",
    title: "Compose night",
    description: "An evening of Compose.",
    chapterId: "chp_nairobi",
    date: "2099-02-20",
    start: "09:00",
    end: "13:00",
    doors: "08:30",
    place: "IN_PERSON",
    venueId: "ven_ihub",
    capacity: "80",
    topicIds: ["top_compose"],
    organiserIds: ["amani"],
    ...changes,
  };
  for (const [name, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) form.append(name, item);
  }
  return form;
}
