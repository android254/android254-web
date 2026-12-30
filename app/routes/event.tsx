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
import { unsavedIdIn, type SaveSessionResult } from "~/features/saving/saved-sessions";
import { openSavedSessions } from "~/features/saving/saved-sessions.server";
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
  const canSave = !isOver && !isCancelled;
  const [rating, updates, saved] = await Promise.all([
    mayRate ? ratingFor(request, config, id) : null,
    isComing ? openUpdates(request, config, id).read() : [],
    canSave ? openSavedSessions(request, config).load(id) : null,
  ]);
  const details = { ...event.value, joinUrl };
  return data(
    { event: details, rsvp, managePath, ticketPath: myTicketPath, rating, updates, saved, id },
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
  const intent = form.get("intent");
  if (intent === "save" || intent === "unsave") {
    const sessionId = String(form.get("sessionId") ?? "");
    return saveSession(request, context.get(configContext), params.id, sessionId, intent);
  }
  const { headers, ...rsvps } = openRsvps(request, context.get(configContext));
  const saved = await rsvps.change(params.id, intent !== "cancel");
  // A conflict is a member who has already answered, such as in the app.
  if (saved.ok || saved.reason === "conflict") return data<RsvpResult>({ done: true }, { headers });
  if (saved.reason === "signedOut") return signIn(params.id, headers);
  const isClosed = saved.reason === "invalid" || saved.reason === "notFound";
  return data<RsvpResult>(
    { problem: isClosed ? "closed" : "failed" },
    { status: isClosed ? 409 : 503, headers },
  );
}

async function saveSession(
  request: Request,
  config: SiteConfig,
  eventId: string,
  sessionId: string,
  intent: "save" | "unsave",
) {
  const { headers, change } = openSavedSessions(request, config);
  const saved = await change(sessionId, intent === "save");
  if (saved.ok) return data<SaveSessionResult>({ done: true }, { headers });
  if (saved.reason === "signedOut") return signIn(eventId, headers);
  return data<SaveSessionResult>({ problem: "failed", sessionId }, { status: 503, headers });
}

const signIn = (eventId: string, headers: Headers) =>
  redirect(`/sign-in?${new URLSearchParams({ returnTo: eventPath(eventId) })}`, { headers });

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
  const { event, rsvp, managePath, rating, updates, saved } = loaderData;
  // Only on a page that loads again without scripts. With them, each button gets its own answer.
  const unsavedId = unsavedIdIn(actionData);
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
      saved={saved}
      unsavedId={unsavedId}
      result={unsavedId ? undefined : (actionData as RsvpResult | undefined)}
    />
  );
}
