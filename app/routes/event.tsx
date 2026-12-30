import { data, redirect, useRouteLoaderData, useSearchParams } from "react-router";
import { configContext, type SiteConfig } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { EventPage, ratingNotices, type Rating } from "~/features/meetup/event-page";
import { eventPath } from "~/features/meetup/meetup";
import { loadMeetup } from "~/features/meetup/meetups.server";
import type { RsvpResult } from "~/features/meetup/rsvp-button";
import { openRsvps } from "~/features/meetup/rsvps.server";
import { managePath as manageMeetupPath } from "~/features/organise/organise";
import { hasRated, ratePath } from "~/features/ratings/ratings";
import { lastDayOf, openRatings } from "~/features/ratings/ratings.server";
import { ticketPath } from "~/features/ticket/ticket";
import { openUpdates } from "~/features/updates/updates.server";
import type { loader as rootLoader } from "~/root";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/event";

export async function loader({ request, context, params }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const { headers, ...rsvps } = openRsvps(request, config);
  const { id } = params;
  const [event, rsvp] = await Promise.all([loadMeetup(config, id), rsvps.mine(id)]);
  if (!event.ok) return data({ event: null, rsvp, id }, { status: 503, headers });
  if (!event.value) throw data(null, { status: 404, headers });
  const isOrganising = rsvp?.status === "organising";
  const joinUrl = isOrganising || rsvp?.status === "going" ? event.value.joinUrl : null;
  const managePath = isOrganising ? manageMeetupPath(id) : null;
  const { isOver, isCancelled, venue } = event.value;
  const needsTicket = rsvp?.status === "going" && venue !== null && !isOver && !isCancelled;
  const myTicketPath = needsTicket ? ticketPath(id) : null;
  const mayRate = isOver && !isCancelled && rsvp !== null && !isOrganising;
  const isComing = isOrganising || rsvp?.status === "going";
  const [rating, updates] = await Promise.all([
    mayRate ? ratingFor(request, config, id) : null,
    isComing ? openUpdates(request, config, id).read() : [],
  ]);
  const details = { ...event.value, joinUrl };
  return data(
    { event: details, rsvp, managePath, ticketPath: myTicketPath, rating, updates, id },
    { headers },
  );
}

// Null for someone who can't rate it. The page is still useful when this can't be loaded.
async function ratingFor(request: Request, config: SiteConfig, id: string): Promise<Rating | null> {
  const mine = await openRatings(request, config).mine(id);
  if (!mine.ok || !mine.value.canRate) return null;
  return {
    path: ratePath(id),
    lastDay: lastDayOf(mine.value.closesAt),
    isRated: hasRated(mine.value),
  };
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

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta({ loaderData }: Route.MetaArgs) {
  const event = loaderData?.event;
  if (!event) return pageMeta("Event", "An Android254 event.");
  return pageMeta(event.title, `${event.date}, ${event.venue ?? "online"}. ${event.description}`);
}

export default function EventRoute({ loaderData, actionData }: Route.ComponentProps) {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  const [search] = useSearchParams();
  if (!loaderData.event) {
    return <Unavailable title="Couldn’t load the event" retry={eventPath(loaderData.id)} />;
  }
  const { event, rsvp, managePath, rating, updates } = loaderData;
  const myTicketPath = loaderData.ticketPath;
  return (
    <EventPage
      event={event}
      rsvp={rsvp}
      managePath={managePath}
      ticketPath={myTicketPath}
      rating={rating}
      updates={updates}
      ratingNotice={ratingNotices.find((notice) => notice === search.get("ratings"))}
      signedIn={Boolean(root?.viewer)}
      result={actionData}
    />
  );
}
