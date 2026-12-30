import { eventPath } from "~/features/meetup/meetup";
import { managePath } from "~/features/organise/organise";

export const ratePath = (eventId: string) => `${eventPath(eventId)}/rate`;
export const meetupFeedbackPath = (eventId: string) => `${managePath(eventId)}/feedback`;
export const talkFeedbackPath = (eventId: string, sessionId: string) =>
  `${meetupFeedbackPath(eventId)}/${encodeURIComponent(sessionId)}`;
export const speakerFeedbackPath = (sessionId: string) =>
  `/speak/feedback/${encodeURIComponent(sessionId)}`;

export const COMMENT_MAX = 600;

// What the member sent, as the API has it. What's left out is taken back.
export type Ratings = {
  stars: number | null;
  comment: string | null;
  firstMeetup: boolean | null;
  sessions: { sessionId: string; stars: number; comment: string | null }[];
};

export type MyRatings = {
  eventId: string;
  eventTitle: string;
  eventStartsAt: string;
  canRate: boolean;
  closesAt: string;
  rating: Omit<Ratings, "sessions"> | null;
  sessions: {
    sessionId: string;
    title: string;
    startsAt: string;
    speakerNames: string[];
    rating: { stars: number; comment: string | null } | null;
  }[];
};

export type CommentStatus = "PENDING" | "APPROVED" | "HIDDEN";

export type FeedbackComment = {
  id: string;
  text: string;
  // Only for an organiser reading a talk's feedback.
  status: CommentStatus | null;
};

export type Feedback = {
  // False until five people have rated. The rest is then empty.
  ready: boolean;
  average: number | null;
  ratingCount: number | null;
  attendedCount: number | null;
  // Null for a talk.
  firstMeetupCount: number | null;
  distribution: { stars: number; count: number }[];
  comments: FeedbackComment[];
};

export const hasRated = ({ rating, sessions }: MyRatings) =>
  rating !== null || sessions.some((session) => session.rating !== null);

export type Bar = { label: string; count: number; percent: number };

// One bar for each answer. The two lowest share one, as in the app.
export function barsOf({ distribution }: Feedback): Bar[] {
  const countOf = (...stars: number[]) =>
    distribution
      .filter((answer) => stars.includes(answer.stars))
      .reduce((total, { count }) => total + count, 0);
  const counts = [
    { label: "Loved it! (5)", count: countOf(5) },
    { label: "Good (4)", count: countOf(4) },
    { label: "Okay (3)", count: countOf(3) },
    { label: "Meh or not for me (1–2)", count: countOf(1, 2) },
  ];
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  return counts.map((bar) => ({
    ...bar,
    percent: total === 0 ? 0 : Math.round((bar.count / total) * 100),
  }));
}
