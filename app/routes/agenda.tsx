import { data, redirect, useSearchParams } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { agendaPath, type AgendaResult } from "~/features/organise/agenda";
import {
  openAgenda,
  problemFor,
  requireProgramme,
  toAgenda,
} from "~/features/organise/agenda.server";
import { agendaDones, AgendaPage } from "~/features/organise/agenda-page";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/agenda";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const { headers } = agenda;
  const programme = await requireProgramme(agenda, agendaPath(id));
  if (!programme) return data({ agenda: null, id }, { status: 503, headers });
  return data({ agenda: toAgenda(programme, new Date()), id }, { headers });
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const form = await request.formData();
  const text = (name: string) => String(form.get(name) ?? "");
  const agenda = openAgenda(request, context.get(configContext), id);
  const { headers } = agenda;
  const [intent, sessionId, other] = [text("intent"), text("sessionId"), text("other")];

  const send = () => {
    if (intent === "plan") return agenda.followPlan();
    if (intent === "remove" && sessionId) return agenda.remove(sessionId, text("kind") === "break");
    if (intent === "up" && sessionId && other) return agenda.place(sessionId, { before: other });
    if (intent === "down" && sessionId && other) return agenda.place(sessionId, { after: other });
    return null;
  };
  const sent = await send();
  if (!sent) return redirect(agendaPath(id), { headers });
  if (sent.ok && intent === "remove") {
    return redirect(`${agendaPath(id)}?done=removed`, { headers });
  }
  // Without an error status, so the list loads again after someone else changed it.
  const result: AgendaResult = sent.ok ? { done: true } : { problem: problemFor(sent.reason) };
  return data(result, { headers });
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta({ loaderData }: Route.MetaArgs) {
  const title = loaderData?.agenda?.meetup.title;
  return [
    ...pageMeta(title ? `Agenda · ${title}` : "Agenda", "Manage a meetup’s agenda."),
    { name: "robots", content: "noindex" },
  ];
}

export default function AgendaRoute({ loaderData, actionData }: Route.ComponentProps) {
  const [search] = useSearchParams();
  const { agenda, id } = loaderData;
  if (!agenda) return <Unavailable title="Couldn’t load the agenda" retry={agendaPath(id)} />;
  return (
    <AgendaPage
      agenda={agenda}
      done={agendaDones.find((done) => done === search.get("done"))}
      result={actionData}
    />
  );
}
