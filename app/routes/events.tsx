import { data, type ShouldRevalidateFunctionArgs } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { dateIn } from "~/features/meetup/calendar";
import { EventsPage } from "~/features/meetup/events-page";
import { loadMeetups } from "~/features/meetup/meetups.server";
import { openRsvps } from "~/features/meetup/rsvps.server";
import type { Route } from "./+types/events";

export function meta() {
  return pageMeta("Events", "Free Android and Kotlin meetups in Nairobi, Kampala and online.");
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const rsvps = openRsvps(request, config);
  const [meetups, goingTo] = await Promise.all([loadMeetups(config), rsvps.goingTo()]);
  const today = dateIn(new Date().toISOString());
  return data({ meetups, goingTo, today }, { status: meetups ? 200 : 503, headers: rsvps.headers });
}

// Every event is already here, so picking a date or month is instant.
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  return currentUrl.search === nextUrl.search && defaultShouldRevalidate;
}

export default function EventsRoute({ loaderData }: Route.ComponentProps) {
  return <EventsPage {...loaderData} />;
}
