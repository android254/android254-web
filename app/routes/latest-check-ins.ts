import { configContext } from "~/core/config.server";
import { openCheckIn } from "~/features/check-in/check-in.server";
import type { Route } from "./+types/latest-check-ins";

// What an open check-in page asks every half a minute, for other organisers' check-ins.
export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const { headers, desk } = openCheckIn(request, context.get(configContext), id);
  const latest = await desk();
  if (!latest.ok) return Response.json(null, { status: 503, headers });
  return Response.json(latest.value, { headers });
}
