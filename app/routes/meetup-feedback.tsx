import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { dateOf } from "~/features/meetup/meetup-dates.server";
import { managePath } from "~/features/organise/organise";
import { FeedbackPage } from "~/features/ratings/feedback-page";
import { meetupFeedbackPath } from "~/features/ratings/ratings";
import { openRatings, toTalks } from "~/features/ratings/ratings.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/meetup-feedback";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const ratings = openRatings(request, context.get(configContext));
  const { headers } = ratings;
  const [feedback, event, sessions] = await Promise.all([
    ratings.meetupFeedback(id),
    ratings.event(id),
    ratings.sessions(id),
  ]);
  for (const answer of [feedback, event, sessions]) {
    if (answer.ok) continue;
    if (answer.reason === "signedOut") return ratings.signIn(meetupFeedbackPath(id));
    if (answer.reason === "notFound") throw data(null, { status: 404, headers });
  }
  if (!feedback.ok || !event.ok || !sessions.ok) {
    return data({ page: null, id }, { status: 503, headers });
  }
  const page = {
    feedback: feedback.value,
    title: event.value.title,
    about: dateOf(event.value.startsAt),
    talks: { eventId: id, items: toTalks(sessions.value.items) },
  };
  return data({ page, id }, { headers });
}

export function meta() {
  return [
    ...pageMeta("Meetup feedback", "How people rated an Android254 meetup."),
    { name: "robots", content: "noindex" },
  ];
}

export default function MeetupFeedbackRoute({ loaderData }: Route.ComponentProps) {
  const { page, id } = loaderData;
  if (!page) return <Unavailable title="Couldn’t load feedback" retry={meetupFeedbackPath(id)} />;
  return (
    <FeedbackPage {...page} reader="meetup" back={{ to: managePath(id), label: "The meetup" }} />
  );
}
