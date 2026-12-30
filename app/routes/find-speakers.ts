import { configContext } from "~/core/config.server";
import { findMembers } from "~/features/organise/agenda.server";
import type { Route } from "./+types/find-speakers";

// Members to add to a session, by name.
export async function loader({ request, context }: Route.LoaderArgs) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  const { headers, found } = await findMembers(request, context.get(configContext), query);
  return Response.json({ query, members: found }, { headers });
}
