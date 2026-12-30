import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { eventPath } from "~/features/meetup/meetup";
import { ticketPath } from "~/features/ticket/ticket";
import { openTickets } from "~/features/ticket/ticket.server";
import { TicketPage } from "~/features/ticket/ticket-page";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/ticket";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const tickets = openTickets(request, context.get(configContext));
  const { headers } = tickets;
  const mine = await tickets.mine(id);
  if (mine.ok) return data({ ticket: mine.value, id }, { headers });
  if (mine.reason === "signedOut") return tickets.signIn(ticketPath(id));
  // The event says whether they're going, or that there's no such event.
  if (mine.reason === "notFound") return redirect(eventPath(id), { headers });
  return data({ ticket: null, id }, { status: 503, headers });
}

export function meta() {
  return [
    ...pageMeta("Your ticket", "Your ticket to an Android254 event."),
    { name: "robots", content: "noindex" },
  ];
}

export default function TicketRoute({ loaderData: { ticket, id } }: Route.ComponentProps) {
  if (!ticket) return <Unavailable title="Couldn’t load your ticket" retry={ticketPath(id)} />;
  return <TicketPage key={id} ticket={ticket} />;
}
