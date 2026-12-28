import { data, useRouteLoaderData } from "react-router";
import type { Route } from "./+types/home";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { HomePage } from "~/features/home/home-page";
import { loadNextMeetup } from "~/features/meetup/meetups.server";
import { openRsvps } from "~/features/meetup/rsvps.server";
import type { loader as rootLoader } from "~/root";

export function meta() {
  return pageMeta(
    "Android254",
    "East Africa's Android and Kotlin community. Free monthly meetups in Nairobi, Kampala and beyond.",
  );
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const rsvps = openRsvps(request, config);
  const meetup = await loadNextMeetup(config);
  const rsvp = meetup && (await rsvps.mine(meetup.id));
  return data({ meetup, rsvp }, { headers: rsvps.headers });
}

export default function Home({ loaderData: { meetup, rsvp } }: Route.ComponentProps) {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  return <HomePage meetup={meetup} signedIn={Boolean(root?.viewer)} rsvp={rsvp} />;
}
