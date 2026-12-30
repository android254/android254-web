import { redirect } from "react-router";
import { openApi } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { dateOf, dayOf } from "~/features/meetup/meetup-dates.server";
import type { CommentStatus, Feedback, MyRatings, Ratings } from "./ratings";

type ApiEvent = { id: string; title: string; startsAt: string };
type ApiSession = {
  id: string;
  title: string;
  format: string;
  startsAt: string;
  speakers: { name: string }[];
};

const eventOf = (id: string) => `events/${encodeURIComponent(id)}`;
const sessionOf = (id: string) => `sessions/${encodeURIComponent(id)}`;

// The backend decides who may rate and who may read the feedback.
// Return `headers` with the response, or refreshed sessions are lost.
export function openRatings(request: Request, config: SiteConfig) {
  const { headers, call } = openApi(request, config);
  return {
    headers,
    mine: (eventId: string) => call<MyRatings>(`${eventOf(eventId)}/rating`),
    save: (eventId: string, ratings: Ratings) =>
      call<MyRatings>(`${eventOf(eventId)}/rating`, { method: "PUT", body: ratings }),

    event: (eventId: string) => call<ApiEvent>(eventOf(eventId)),
    session: (sessionId: string) => call<ApiSession>(sessionOf(sessionId)),
    sessions: (eventId: string) => call<{ items: ApiSession[] }>(`${eventOf(eventId)}/sessions`),

    meetupFeedback: (eventId: string) => call<Feedback>(`${eventOf(eventId)}/feedback`),
    talkFeedback: (sessionId: string) => call<Feedback>(`${sessionOf(sessionId)}/feedback`),
    screen: (sessionId: string, commentId: string, status: CommentStatus) =>
      call<Feedback>(`${sessionOf(sessionId)}/feedback/comments/${encodeURIComponent(commentId)}`, {
        method: "PUT",
        body: { status },
      }),

    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}

export const toTalks = (sessions: ApiSession[]) =>
  sessions.filter(({ format }) => format !== "BREAK").map(toTalk);

export const toTalk = ({ id, title, startsAt, speakers }: ApiSession) => ({
  id,
  title,
  date: dateOf(startsAt),
  speakers: speakers.map(({ name }) => name).join(", "),
});

// The last day to rate, such as "Fri 29 Jan". Rating closes as that day ends.
export function lastDayOf(closesAt: string): string {
  const { weekday, date, month } = dayOf(new Date(Date.parse(closesAt) - 1).toISOString());
  return `${weekday} ${date} ${month}`;
}
