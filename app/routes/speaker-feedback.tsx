import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { FeedbackPage } from "~/features/ratings/feedback-page";
import { speakerFeedbackPath } from "~/features/ratings/ratings";
import { openRatings, toTalk } from "~/features/ratings/ratings.server";
import { talksPath } from "~/features/speak/talk-steps";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/speaker-feedback";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { sessionId } }: Route.LoaderArgs) {
  const ratings = openRatings(request, context.get(configContext));
  const { headers } = ratings;
  const [feedback, session] = await Promise.all([
    ratings.talkFeedback(sessionId),
    ratings.session(sessionId),
  ]);
  for (const answer of [feedback, session]) {
    if (answer.ok) continue;
    if (answer.reason === "signedOut") return ratings.signIn(speakerFeedbackPath(sessionId));
    if (answer.reason === "notFound") throw data(null, { status: 404, headers });
  }
  if (!feedback.ok || !session.ok) {
    return data({ page: null, sessionId }, { status: 503, headers });
  }
  // An organiser is sent every comment with its status. This page is what the speaker gets.
  const comments = feedback.value.comments
    .filter(({ status }) => status === null || status === "APPROVED")
    .map((comment) => ({ ...comment, status: null }));
  const page = { feedback: { ...feedback.value, comments }, talk: toTalk(session.value) };
  return data({ page, sessionId }, { headers });
}

export function meta() {
  return [
    ...pageMeta("Talk feedback", "How people rated your Android254 talk."),
    { name: "robots", content: "noindex" },
  ];
}

export default function SpeakerFeedbackRoute({ loaderData }: Route.ComponentProps) {
  const { page, sessionId } = loaderData;
  if (!page) {
    return <Unavailable title="Couldn’t load feedback" retry={speakerFeedbackPath(sessionId)} />;
  }
  return (
    <FeedbackPage
      reader="speaker"
      title={page.talk.title}
      about={page.talk.date}
      feedback={page.feedback}
      back={{ to: talksPath, label: "My talks" }}
    />
  );
}
