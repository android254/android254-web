import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { agendaPath, newBreakPath } from "~/features/organise/agenda";
import { openAgenda, placesForBreak, requireChangeable } from "~/features/organise/agenda.server";
import { BreakFormPage } from "~/features/organise/break-form";
import { saveBreak } from "~/features/organise/save-agenda.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/new-break";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const { headers } = agenda;
  const programme = await requireChangeable(agenda, id, newBreakPath(id));
  if (!programme) return data({ form: null, id }, { status: 503, headers });
  const { places, canComeFirst } = placesForBreak(programme, new Date());
  const [usual] = places;
  if (!usual) return redirect(agendaPath(id), { headers });
  const form = {
    meetup: { id, title: programme.event.title },
    answers: { title: "Tea break", minutes: "15", after: usual.id },
    places,
    canComeFirst,
    draftKey: crypto.randomUUID(),
  };
  return data({ form, id }, { headers });
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const form = await request.formData();
  const draftKey = String(form.get("draftKey") || crypto.randomUUID());
  return saveBreak(form, agenda, id, (answers) => agenda.addBreak(answers, draftKey));
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Add a break", "Add a break to a meetup."),
    { name: "robots", content: "noindex" },
  ];
}

export default function NewBreakRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { form, id } = loaderData;
  if (!form) return <Unavailable title="Couldn’t load the agenda" retry={newBreakPath(id)} />;
  return <BreakFormPage {...form} breakId={null} action={newBreakPath(id)} result={actionData} />;
}
