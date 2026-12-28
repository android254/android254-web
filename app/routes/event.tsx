import { data, redirect, useRouteLoaderData } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { EventPage } from "~/features/meetup/event-page";
import { eventPath } from "~/features/meetup/meetup";
import { loadMeetup } from "~/features/meetup/meetups.server";
import type { RsvpResult } from "~/features/meetup/rsvp-button";
import { openRsvps } from "~/features/meetup/rsvps.server";
import type { loader as rootLoader } from "~/root";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/event";

export async function loader({ request, context, params }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const { headers, ...rsvps } = openRsvps(request, config);
  const [event, rsvp] = await Promise.all([loadMeetup(config, params.id), rsvps.mine(params.id)]);
  if (!event.ok) return data({ event: null, rsvp, id: params.id }, { status: 503, headers });
  if (!event.value) throw data(null, { status: 404, headers });
  const joinUrl = rsvp?.status === "going" ? event.value.joinUrl : null;
  return data({ event: { ...event.value, joinUrl }, rsvp, id: params.id }, { headers });
}

// Also used by the card on the home page.
export async function action({ request, context, params }: Route.ActionArgs) {
  const form = await request.formData();
  const { headers, ...rsvps } = openRsvps(request, context.get(configContext));
  const saved = await rsvps.change(params.id, form.get("intent") !== "cancel");
  // A conflict is a member who has already answered, such as in the app.
  if (saved.ok || saved.reason === "conflict") return data<RsvpResult>({ done: true }, { headers });
  if (saved.reason === "signedOut") {
    const returnTo = eventPath(params.id);
    return redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers });
  }
  const isClosed = saved.reason === "invalid" || saved.reason === "notFound";
  return data<RsvpResult>(
    { problem: isClosed ? "closed" : "failed" },
    { status: isClosed ? 409 : 503, headers },
  );
}

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  try {
    return await serverAction();
  } catch (error) {
    if (error instanceof Response) throw error;
    return { problem: "failed" as const };
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  const event = loaderData?.event;
  if (!event) return pageMeta("Event", "An Android254 event.");
  return pageMeta(event.title, `${event.date}, ${event.venue ?? "online"}. ${event.description}`);
}

export default function EventRoute({ loaderData, actionData }: Route.ComponentProps) {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  const { event, rsvp, id } = loaderData;
  if (!event) return <Unavailable title="Couldn’t load the event" retry={eventPath(id)} />;
  return (
    <EventPage event={event} rsvp={rsvp} signedIn={Boolean(root?.viewer)} result={actionData} />
  );
}
