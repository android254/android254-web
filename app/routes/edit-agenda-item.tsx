import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { hoursOf } from "~/features/meetup/meetup-dates.server";
import { agendaItemPath, agendaPath } from "~/features/organise/agenda";
import { answersOfBreak, answersOfSession } from "~/features/organise/agenda-answers";
import { openAgenda, requireChangeable, toAgenda } from "~/features/organise/agenda.server";
import { BreakFormPage, type BreakFormResult } from "~/features/organise/break-form";
import { saveBreak, saveSession } from "~/features/organise/save-agenda.server";
import { SessionFormPage, type SessionFormResult } from "~/features/organise/session-form";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/edit-agenda-item";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id, itemId } }: Route.LoaderArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const { headers } = agenda;
  const programme = await requireChangeable(agenda, id, agendaItemPath(id, itemId));
  if (!programme) return data({ kind: null, id, itemId }, { status: 503, headers });
  const { event, sessions } = programme;
  const session = sessions.find((other) => other.id === itemId);
  const item = toAgenda(programme, new Date()).items.find((other) => other.id === itemId);
  if (!session || !item?.canEdit) {
    return redirect(`${agendaPath(id)}?done=changed`, { headers });
  }
  const page = { id, itemId, meetup: { id, title: event.title } };
  if (item.isBreak) {
    return data({ ...page, kind: "break" as const, answers: answersOfBreak(session) }, { headers });
  }
  const hours = hoursOf(event.startsAt, event.endsAt);
  return data(
    { ...page, kind: "session" as const, answers: answersOfSession(session), hours },
    { headers },
  );
}

type Result =
  { kind: "break"; result: BreakFormResult } | { kind: "session"; result: SessionFormResult };

export async function action({ request, context, params: { id, itemId } }: Route.ActionArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const form = await request.formData();
  // Only the break's form has a length.
  if (form.has("minutes")) {
    const saved = await saveBreak(form, agenda, id, (answers) => agenda.saveBreak(itemId, answers));
    if (saved instanceof Response) return saved;
    return data<Result>({ kind: "break", result: saved.data }, saved.init ?? undefined);
  }
  const saved = await saveSession(form, agenda, id, itemId, (answers) =>
    agenda.saveSession(itemId, answers),
  );
  if (saved instanceof Response) return saved;
  return data<Result>({ kind: "session", result: saved.data }, saved.init ?? undefined);
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    ...pageMeta(
      loaderData?.kind === "break" ? "Edit break" : "Edit session",
      "Change a meetup’s agenda.",
    ),
    { name: "robots", content: "noindex" },
  ];
}

export default function EditAgendaItemRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { id, itemId } = loaderData;
  const path = agendaItemPath(id, itemId);
  if (!loaderData.kind) return <Unavailable title="Couldn’t load the agenda" retry={path} />;
  // The connection dropped before the server could answer.
  const lost = actionData && "problem" in actionData ? { problem: actionData.problem } : undefined;
  const answer = actionData && "kind" in actionData ? actionData : undefined;
  if (loaderData.kind === "break") {
    return (
      <BreakFormPage
        meetup={loaderData.meetup}
        answers={loaderData.answers}
        breakId={itemId}
        places={[]}
        canComeFirst={false}
        action={path}
        result={answer?.kind === "break" ? answer.result : lost}
      />
    );
  }
  return (
    <SessionFormPage
      meetup={loaderData.meetup}
      hours={loaderData.hours}
      answers={loaderData.answers}
      sessionId={itemId}
      action={path}
      result={answer?.kind === "session" ? answer.result : lost}
    />
  );
}
