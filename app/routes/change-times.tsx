import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { timesPath } from "~/features/organise/agenda";
import { openAgenda } from "~/features/organise/agenda.server";
import { loadTimes, saveTimes } from "~/features/organise/save-agenda.server";
import { timesResultOf, TimesPage, type PreviewResult } from "~/features/organise/times-page";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/change-times";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id, itemId } }: Route.LoaderArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const { headers } = agenda;
  const times = await loadTimes(agenda, id, itemId, "canChangeTimes", timesPath(id, itemId));
  return data({ times, id, itemId }, { status: times ? 200 : 503, headers });
}

export async function action({ request, context, params: { id, itemId } }: Route.ActionArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  return saveTimes(await request.formData(), agenda, id, itemId);
}

export const clientAction = async ({ request, serverAction }: Route.ClientActionArgs) => {
  const isPreview = (await request.clone().formData()).get("intent") === "preview";
  const lost: PreviewResult = { previewProblem: "failed" };
  return orFailed(serverAction(), isPreview ? lost : undefined);
};

export function meta() {
  return [
    ...pageMeta("Change times", "Change when a session is on."),
    { name: "robots", content: "noindex" },
  ];
}

export default function ChangeTimesRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { times, id, itemId } = loaderData;
  const path = timesPath(id, itemId);
  if (!times) return <Unavailable title="Couldn’t load the agenda" retry={path} />;
  return (
    <TimesPage
      {...times}
      isStarting={false}
      action={path}
      preview={null}
      result={timesResultOf(actionData)}
    />
  );
}
