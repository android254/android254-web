import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { problemOf } from "~/features/editing/problems";
import { eventPath } from "~/features/meetup/meetup";
import { RateMeetup, type RateMeetupResult } from "~/features/ratings/rate-meetup";
import { isEmptyRatings, readRatings } from "~/features/ratings/rating-answers";
import { ratePath } from "~/features/ratings/ratings";
import { lastDayOf, openRatings } from "~/features/ratings/ratings.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/rate-meetup";

export const handle: PageHandle = { hideFooter: true };

const closedPath = (id: string) => `${eventPath(id)}?ratings=closed`;

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const ratings = openRatings(request, context.get(configContext));
  const { headers } = ratings;
  const mine = await ratings.mine(id);
  if (mine.ok) {
    if (!mine.value.canRate) return redirect(closedPath(id), { headers });
    const page = { mine: mine.value, lastDay: lastDayOf(mine.value.closesAt) };
    return data({ page, id }, { headers });
  }
  if (mine.reason === "signedOut") return ratings.signIn(ratePath(id));
  if (mine.reason === "notFound") throw data(null, { status: 404, headers });
  return data({ page: null, id }, { status: 503, headers });
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const ratings = openRatings(request, context.get(configContext));
  const { headers } = ratings;
  const sent = readRatings(await request.formData());
  const saved = await ratings.save(id, sent);
  if (saved.ok) {
    const notice = isEmptyRatings(sent) ? "" : "?ratings=sent";
    return redirect(`${eventPath(id)}${notice}`, { headers });
  }
  // It closed while the form was open.
  if (saved.reason === "conflict" || saved.reason === "notFound") {
    return redirect(closedPath(id), { headers });
  }
  return data<RateMeetupResult>(
    { problem: problemOf(saved.reason), sent },
    { status: 503, headers },
  );
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Rate the meetup", "Tell Android254 how the meetup and its talks were."),
    { name: "robots", content: "noindex" },
  ];
}

export default function RateMeetupRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { page, id } = loaderData;
  if (!page) return <Unavailable title="Couldn’t load the sessions" retry={ratePath(id)} />;
  return <RateMeetup {...page} result={actionData} />;
}
