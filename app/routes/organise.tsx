import { data, useSearchParams } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { MyMeetups } from "~/features/organise/my-meetups";
import { organisePath } from "~/features/organise/organise";
import { calendarFeedOf, openOrganiser, toMeetup } from "~/features/organise/organise.server";
import type { PageHandle } from "~/shell/page-handle";
import type { Route } from "./+types/organise";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const organiser = openOrganiser(request, config);
  const { headers } = organiser;
  const calendarFeed = calendarFeedOf(config);
  const events = await organiser.events();
  if (events.ok) {
    return data({ meetups: events.value.items.map(toMeetup), calendarFeed }, { headers });
  }
  if (events.reason === "signedOut") return organiser.signIn(organisePath);
  if (events.reason === "notFound") throw data(null, { status: 404, headers });
  return data({ meetups: null, calendarFeed }, { status: 503, headers });
}

export function meta() {
  return [
    ...pageMeta("Your meetups", "The Android254 meetups you organise."),
    { name: "robots", content: "noindex" },
  ];
}

export default function OrganiseRoute({ loaderData }: Route.ComponentProps) {
  const wasRemoved = useSearchParams()[0].has("removed");
  return <MyMeetups {...loaderData} wasRemoved={wasRemoved} />;
}
