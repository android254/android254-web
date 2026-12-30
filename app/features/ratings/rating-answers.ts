import type { MyRatings, Ratings } from "./ratings";

const SESSION_STARS = "stars:";

export const starsField = (sessionId: string) => `${SESSION_STARS}${sessionId}`;
export const commentField = (sessionId: string) => `comment:${sessionId}`;

export function readRatings(form: FormData): Ratings {
  const sessions = [...form.keys()]
    .filter((name) => name.startsWith(SESSION_STARS))
    .flatMap((name) => {
      const sessionId = name.slice(SESSION_STARS.length);
      const stars = starsIn(form, name);
      // A comment without a rating isn't shown on the page, so it isn't sent either.
      return stars ? [{ sessionId, stars, comment: textIn(form, commentField(sessionId)) }] : [];
    });
  const firstMeetup = form.get("firstMeetup");
  return {
    stars: starsIn(form, "stars"),
    comment: textIn(form, "comment"),
    firstMeetup: firstMeetup === "yes" ? true : firstMeetup === "no" ? false : null,
    sessions,
  };
}

export const savedRatings = ({ rating, sessions }: MyRatings): Ratings => ({
  stars: rating?.stars ?? null,
  comment: rating?.comment ?? null,
  firstMeetup: rating?.firstMeetup ?? null,
  sessions: sessions.flatMap(({ sessionId, rating: given }) =>
    given ? [{ sessionId, stars: given.stars, comment: given.comment }] : [],
  ),
});

export const isSameRatings = (one: Ratings, other: Ratings) => keyOf(one) === keyOf(other);

export const isEmptyRatings = ({ stars, comment, firstMeetup, sessions }: Ratings) =>
  stars === null && comment === null && firstMeetup === null && sessions.length === 0;

const keyOf = ({ stars, comment, firstMeetup, sessions }: Ratings) =>
  JSON.stringify([
    stars,
    comment,
    firstMeetup,
    sessions.map((session) => [session.sessionId, session.stars, session.comment]).sort(),
  ]);

function starsIn(form: FormData, name: string): number | null {
  const stars = Number(form.get(name));
  return Number.isInteger(stars) && stars >= 1 && stars <= 5 ? stars : null;
}

// Forms send line breaks as two characters, which would count twice towards the limit.
const textIn = (form: FormData, name: string): string | null =>
  String(form.get(name) ?? "")
    .replaceAll("\r\n", "\n")
    .trim() || null;
