import { data, redirect, useSearchParams } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { UPDATE_MAX, writeUpdatePath } from "~/features/updates/updates";
import { openUpdates, toUpdates } from "~/features/updates/updates.server";
import { WriteUpdatePage, type WriteUpdateResult } from "~/features/updates/write-update-page";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/write-update";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const updates = openUpdates(request, context.get(configContext), id);
  const { headers } = updates;
  const [event, sent] = await Promise.all([updates.event(), updates.sent()]);
  const problem = !event.ok ? event.reason : !sent.ok ? sent.reason : null;
  if (problem === "signedOut") return updates.signIn(writeUpdatePath(id));
  if (problem === "notFound") throw data(null, { status: 404, headers });
  if (!event.ok || !sent.ok) return data({ page: null, id }, { status: 503, headers });

  const { title, status, endsAt, canRun } = event.value;
  const now = new Date();
  const isOn = status === "SCHEDULED" && Date.parse(endsAt) > now.getTime();
  const page = {
    meetup: { id, title },
    canSend: canRun && isOn,
    canRun,
    audienceCount: sent.value.audienceCount,
    updates: toUpdates(sent.value.items, now),
    draftKey: crypto.randomUUID(),
  };
  return data({ page, id }, { headers });
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const form = await request.formData();
  const text = String(form.get("text") ?? "")
    .trim()
    .replaceAll("\r\n", "\n");
  const draftKey = String(form.get("draftKey") || crypto.randomUUID());
  const updates = openUpdates(request, context.get(configContext), id);
  const { headers } = updates;
  const stay = (result: WriteUpdateResult, status: number) =>
    data<WriteUpdateResult>({ text, draftKey, ...result }, { status, headers });

  if (!text) return stay({ error: "Write your update first" }, 422);
  if (text.length > UPDATE_MAX) return stay({ error: `Use up to ${UPDATE_MAX} characters` }, 422);
  const sent = await updates.send(text, draftKey);
  if (sent.ok) {
    return redirect(`${writeUpdatePath(id)}?notified=${sent.value.notifiedCount}`, { headers });
  }
  if (sent.reason === "invalid") return stay({ error: "Write it another way" }, 422);
  if (sent.reason === "unavailable") return stay({ problem: "failed" }, 503);
  return stay({ problem: sent.reason === "signedOut" ? "signedOut" : "refused" }, 409);
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Write an update", "Tell everyone who’s going to a meetup."),
    { name: "robots", content: "noindex" },
  ];
}

export default function WriteUpdateRoute({ loaderData, actionData }: Route.ComponentProps) {
  const [search] = useSearchParams();
  const { page, id } = loaderData;
  if (!page) return <Unavailable title="Couldn’t load the updates" retry={writeUpdatePath(id)} />;
  const notified = search.get("notified");
  return (
    <WriteUpdatePage
      // Starts empty again after sending one.
      key={page.draftKey}
      {...page}
      notified={notified === null ? null : Number(notified) || 0}
      result={actionData}
    />
  );
}
