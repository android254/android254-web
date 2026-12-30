import { configContext } from "~/core/config.server";
import { openMeetupDay } from "~/features/home/meetup-day.server";
import type { Route } from "./+types/meetup-day";

// What an open home page asks every half a minute on the day.
export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const { headers, load } = openMeetupDay(request, context.get(configContext));
  const day = await load(id);
  if (!day.ok) return Response.json(null, { status: 503, headers });
  return Response.json(day.value, { headers });
}
