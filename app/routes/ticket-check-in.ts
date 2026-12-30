import { configContext } from "~/core/config.server";
import { openTickets } from "~/features/ticket/ticket.server";
import type { Route } from "./+types/ticket-check-in";

// What an open ticket asks every few seconds.
export async function loader({ request, context, params }: Route.LoaderArgs) {
  const tickets = openTickets(request, context.get(configContext));
  return Response.json(await tickets.checkIn(params.id), { headers: tickets.headers });
}
