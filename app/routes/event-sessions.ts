import { configContext } from "~/core/config.server";
import { loadSessions } from "~/features/meetup/meetups.server";
import type { Route } from "./+types/event-sessions";

// What an open event page asks every half a minute on the day.
export async function loader({ context, params: { id } }: Route.LoaderArgs) {
  const sessions = await loadSessions(context.get(configContext), id);
  return Response.json(sessions.ok ? sessions.value : null, { status: sessions.ok ? 200 : 503 });
}
