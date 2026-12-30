import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { startPath } from "~/features/organise/agenda";
import { openAgenda } from "~/features/organise/agenda.server";
import { loadTimes, startSession, toPreviewResult } from "~/features/organise/save-agenda.server";
import { timesResultOf, TimesPage, type PreviewResult } from "~/features/organise/times-page";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/start-session";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id, itemId } }: Route.LoaderArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  const { headers } = agenda;
  const times = await loadTimes(agenda, id, itemId, "canStart", startPath(id, itemId));
  const preview = times && toPreviewResult(await agenda.previewStart(itemId, true));
  return data({ times, preview, id, itemId }, { status: times ? 200 : 503, headers });
}

export async function action({ request, context, params: { id, itemId } }: Route.ActionArgs) {
  const agenda = openAgenda(request, context.get(configContext), id);
  return startSession(await request.formData(), agenda, id, itemId);
}

export const clientAction = async ({ request, serverAction }: Route.ClientActionArgs) => {
  const isPreview = (await request.clone().formData()).get("intent") === "preview";
  const lost: PreviewResult = { previewProblem: "failed" };
  return orFailed(serverAction(), isPreview ? lost : undefined);
};

export function meta() {
  return [
    ...pageMeta("Start now?", "Start a session or break."),
    { name: "robots", content: "noindex" },
  ];
}

export default function StartSessionRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { times, preview, id, itemId } = loaderData;
  const path = startPath(id, itemId);
  if (!times) return <Unavailable title="Couldn’t load the agenda" retry={path} />;
  return (
    <TimesPage
      {...times}
      isStarting={true}
      action={path}
      preview={preview}
      result={timesResultOf(actionData)}
    />
  );
}
