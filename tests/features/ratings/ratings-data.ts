import type { Feedback, MyRatings } from "~/features/ratings/ratings";

export const mine = (changes: Partial<MyRatings> = {}): MyRatings => ({
  eventId: "evt",
  eventTitle: "January meetup",
  eventStartsAt: "2027-01-24T06:30:00Z",
  canRate: true,
  closesAt: "2027-01-29T21:00:00Z",
  rating: null,
  sessions: [
    {
      sessionId: "ses_1",
      title: "Ktor in anger",
      startsAt: "2027-01-24T06:45:00Z",
      speakerNames: ["Wanjiru Kamau", "Otieno Were"],
      rating: null,
    },
    {
      sessionId: "ses_2",
      title: "Opening words",
      startsAt: "2027-01-24T07:45:00Z",
      speakerNames: [],
      rating: null,
    },
  ],
  ...changes,
});

export const rated = mine({
  rating: { stars: 4, comment: "More chairs", firstMeetup: false },
  sessions: mine().sessions.map((session, index) =>
    index === 0 ? { ...session, rating: { stars: 5, comment: "Great demo" } } : session,
  ),
});

export const feedback = (changes: Partial<Feedback> = {}): Feedback => ({
  ready: true,
  average: 4.6,
  ratingCount: 58,
  attendedCount: 131,
  firstMeetupCount: null,
  distribution: [
    { stars: 5, count: 40 },
    { stars: 4, count: 13 },
    { stars: 3, count: 4 },
    { stars: 2, count: 1 },
    { stars: 1, count: 0 },
  ],
  comments: [{ id: "c1", text: "The foldable demo made it click.", status: null }],
  ...changes,
});

export const tooFew = feedback({
  ready: false,
  average: null,
  ratingCount: null,
  attendedCount: null,
  distribution: [],
  comments: [],
});
