import { data, type ShouldRevalidateFunctionArgs } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import {
  checkInDeskPath,
  isTicketCode,
  readTypedCode,
  type CheckInAnswer,
  type CheckInProblem,
} from "~/features/check-in/check-in";
import { CheckInPage } from "~/features/check-in/check-in-page";
import { openCheckIn, type TicketCode } from "~/features/check-in/check-in.server";
import type { ManagedEvent } from "~/features/organise/organise";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/check-in-desk";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const door = openCheckIn(request, context.get(configContext), id);
  const { headers } = door;
  const event = await door.event();
  if (!event.ok) {
    if (event.reason === "signedOut") return door.signIn(checkInDeskPath(id));
    if (event.reason === "notFound") throw data(null, { status: 404, headers });
    return data({ page: null, id }, { status: 503, headers });
  }
  // A draft has no guest list to load.
  if (event.value.status === "DRAFT") throw data(null, { status: 404, headers });
  const desk = await door.desk();
  if (!desk.ok) return data({ page: null, id }, { status: 503, headers });
  const { title, goingCount } = event.value;
  const page = {
    meetup: { id, title, goingCount },
    closed: closedReason(event.value, Date.now()),
    desk: desk.value,
  };
  return data({ page, id }, { headers });
}

function closedReason({ location, status, endsAt }: ManagedEvent, now: number): string | null {
  if (location.type !== "IN_PERSON") return "Online meetups have no door.";
  if (status === "CANCELLED") return "This meetup was cancelled.";
  return Date.parse(endsAt) <= now ? "This meetup is over." : null;
}

const problems: Record<string, CheckInProblem> = {
  signedOut: "signedOut",
  notFound: "refused",
  conflict: "refused",
};

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const form = await request.formData();
  const door = openCheckIn(request, context.get(configContext), id);
  const { headers } = door;
  const answer = (value: CheckInAnswer, status = 200) =>
    data<CheckInAnswer>(value, { status, headers });
  const key = String(form.get("key") || crypto.randomUUID());
  const isUndo = form.get("intent") === "undo";
  const typed = String(form.get("typed") ?? "").trim();

  const code = isUndo ? null : ticketCodeIn(form);
  if (!isUndo && !code) {
    return typed || !form.has("scanned")
      ? answer({ error: "Type all 6 characters, such as KK7F3Q", typed }, 422)
      : answer({ problem: "notATicket" }, 422);
  }
  const done = code ? await door.checkIn(code, key) : await door.undo(key);
  if (!done.ok) {
    if (isUndo && done.reason === "conflict") return answer({ problem: "nothingToUndo" }, 409);
    const problem = problems[done.reason] ?? "failed";
    return answer({ problem, typed }, problem === "failed" ? 503 : 409);
  }
  const desk = await door.desk();
  return answer({ outcome: done.value, desk: desk.ok ? desk.value : undefined });
}

function ticketCodeIn(form: FormData): TicketCode | null {
  const scanned = form.get("scanned");
  if (typeof scanned === "string") {
    return isTicketCode(scanned) ? { type: "QR_PAYLOAD", value: scanned } : null;
  }
  const typed = readTypedCode(String(form.get("typed") ?? ""));
  return typed ? { type: "SHORT_CODE", value: typed } : null;
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

// Each answer already has the latest count. Loading the page again could fail on a weak connection
// at the door, which would replace it with an error.
export const shouldRevalidate = ({
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) => formMethod !== "POST" && defaultShouldRevalidate;

export function meta() {
  return [
    ...pageMeta("Check people in", "Check people in at the door of a meetup."),
    { name: "robots", content: "noindex" },
  ];
}

export default function CheckInDeskRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { page, id } = loaderData;
  if (!page) return <Unavailable title="Couldn’t load check-in" retry={checkInDeskPath(id)} />;
  return <CheckInPage {...page} result={actionData} />;
}
