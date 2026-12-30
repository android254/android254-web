import { data, useRouteLoaderData } from "react-router";
import type { Route } from "./+types/home";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { HomePage } from "~/features/home/home-page";
import { openMeetupDay } from "~/features/home/meetup-day.server";
import { MeetupDayPage } from "~/features/home/meetup-day-page";
import { loadNextMeetup } from "~/features/meetup/meetups.server";
import { openRsvps } from "~/features/meetup/rsvps.server";
import type { loader as rootLoader } from "~/root";

export function meta() {
  return pageMeta(
    "Android254",
    "East Africa's Android and Kotlin community. Free monthly meetups in Nairobi.",
  );
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const { headers, ...rsvps } = openRsvps(request, config);
  const meetup = await loadNextMeetup(config);
  const rsvp = meetup && (await rsvps.mine(meetup.id));
  const isComing = rsvp?.status === "going" || rsvp?.status === "organising";
  if (!meetup?.isToday || !isComing) return data({ meetup, rsvp, day: null }, { headers });
  const day = await openMeetupDay(request, config).load(meetup.id);
  // Without it, the usual page still leads to the event and the ticket.
  return data({ meetup, rsvp, day: day.ok ? day.value : null }, { headers });
}

export default function Home({ loaderData: { meetup, rsvp, day } }: Route.ComponentProps) {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  const viewer = root?.viewer;
  if (day) {
    return (
      <MeetupDayPage
        key={day.eventId}
        day={day}
        name={viewer?.name ?? null}
        isOrganising={rsvp?.status === "organising"}
      />
    );
  }
  return <HomePage meetup={meetup} signedIn={Boolean(viewer)} rsvp={rsvp} />;
}
