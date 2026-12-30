import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { hoursOf } from "~/features/meetup/meetup-dates.server";
import { newSessionPath } from "~/features/organise/agenda";
import { blankSession } from "~/features/organise/agenda-answers";
import { openAgenda, requireChangeable } from "~/features/organise/agenda.server";
import { saveSession } from "~/features/organise/save-agenda.server";
import { SessionFormPage } from "~/features/organise/session-form";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/new-session";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const { headers } = agenda;
  const programme = await requireChangeable(agenda, id, newSessionPath(id));
  if (!programme) return data({ form: null, id }, { status: 503, headers });
  const { event, sessions } = programme;
  const form = {
    meetup: { id, title: event.title },
    hours: hoursOf(event.startsAt, event.endsAt),
    answers: blankSession(event, sessions),
    draftKey: crypto.randomUUID(),
  };
  return data({ form, id }, { headers });
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const form = await request.formData();
  const draftKey = String(form.get("draftKey") || crypto.randomUUID());
  return saveSession(form, agenda, id, null, (answers) => agenda.addSession(answers, draftKey));
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("New session", "Add a session to a meetup."),
    { name: "robots", content: "noindex" },
  ];
}

export default function NewSessionRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { form, id } = loaderData;
  if (!form) return <Unavailable title="Couldn’t load the agenda" retry={newSessionPath(id)} />;
  return (
    <SessionFormPage {...form} sessionId={null} action={newSessionPath(id)} result={actionData} />
  );
}
