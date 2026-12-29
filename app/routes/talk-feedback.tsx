import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { problemOf } from "~/features/editing/problems";
import type { ScreeningResult } from "~/features/ratings/feedback-comments";
import { FeedbackPage } from "~/features/ratings/feedback-page";
import { meetupFeedbackPath, talkFeedbackPath } from "~/features/ratings/ratings";
import { openRatings, toTalk } from "~/features/ratings/ratings.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/talk-feedback";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params }: Route.LoaderArgs) {
  const { id, sessionId } = params;
  const path = talkFeedbackPath(id, sessionId);
  const ratings = openRatings(request, context.get(configContext));
  const { headers } = ratings;
  // Only its organisers can read the meetup's, so a speaker who guesses this address finds nothing.
  const [feedback, session, meetup] = await Promise.all([
    ratings.talkFeedback(sessionId),
    ratings.session(sessionId),
    ratings.meetupFeedback(id),
  ]);
  for (const answer of [feedback, session, meetup]) {
    if (answer.ok) continue;
    if (answer.reason === "signedOut") return ratings.signIn(path);
    if (answer.reason === "notFound") throw data(null, { status: 404, headers });
  }
  if (!feedback.ok || !session.ok || !meetup.ok) {
    return data({ page: null, id, path }, { status: 503, headers });
  }
  const page = { feedback: feedback.value, talk: toTalk(session.value) };
  return data({ page, id, path }, { headers });
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const form = await request.formData();
  const commentId = String(form.get("commentId") ?? "");
  const status = form.get("status") === "APPROVED" ? "APPROVED" : "HIDDEN";
  const ratings = openRatings(request, context.get(configContext));
  const { headers } = ratings;
  const saved = await ratings.screen(params.sessionId, commentId, status);
  if (saved.ok) return data<ScreeningResult>({ commentId }, { headers });
  // Answered as a success, so the page loads the latest comments.
  if (saved.reason === "notFound") {
    return data<ScreeningResult>({ commentId, problem: "changed" }, { headers });
  }
  return data<ScreeningResult>(
    { commentId, problem: problemOf(saved.reason) },
    { status: 503, headers },
  );
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Talk feedback", "Screen the comments on a talk before its speaker sees them."),
    { name: "robots", content: "noindex" },
  ];
}

export default function TalkFeedbackRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { page, id, path } = loaderData;
  if (!page) return <Unavailable title="Couldn’t load feedback" retry={path} />;
  const { talk, feedback } = page;
  return (
    <FeedbackPage
      reader="screening"
      title={talk.title}
      about={[talk.speakers, talk.date].filter(Boolean).join(" · ")}
      feedback={feedback}
      back={{ to: meetupFeedbackPath(id), label: "Meetup feedback" }}
      result={actionData}
    />
  );
}
