import { configContext } from "~/core/config.server";
import { openAgenda, toAgenda } from "~/features/organise/agenda.server";
import type { Route } from "./+types/latest-agenda";

// What an open agenda asks every half a minute on the day.
export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const { headers, programme } = openAgenda(request, context.get(configContext), id);
  const latest = await programme();
  if (!latest.ok) return Response.json(null, { status: 503, headers });
  return Response.json(toAgenda(latest.value, new Date()), { headers });
}
