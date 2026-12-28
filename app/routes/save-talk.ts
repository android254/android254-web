import { configContext } from "~/core/config.server";
import { firstNameOf } from "~/core/viewer";
import { loadViewer } from "~/core/viewer.server";
import type { SaveRequest, SaveResult } from "~/features/speak/talk-draft";
import { openTalks, talkIdIn } from "~/features/speak/talks.server";
import type { Route } from "./+types/save-talk";

// Where the browser saves the open draft: features/speak/talk-draft.ts.
export async function action({ request, context }: Route.ActionArgs) {
  const id = talkIdIn(request);
  if (!id) return new Response(null, { status: 400 });
  const config = context.get(configContext);
  const { answers, submit } = (await request.json()) as SaveRequest;
  const talks = openTalks(request, config);
  const reply = (result: SaveResult) => Response.json(result, { headers: talks.headers });

  if (Object.keys(answers).length > 0) {
    const saved = await talks.save(id, answers);
    if (!saved.ok) return reply(saved);
  }
  if (!submit) return reply({ ok: true });

  const [submitted, { viewer }] = await Promise.all([
    talks.submit(id),
    loadViewer(request, config),
  ]);
  if (!submitted.ok) return reply(submitted);
  const firstName = firstNameOf(viewer?.name ?? "");
  return reply({ ok: true, sent: { firstName, playStoreUrl: config.playStoreUrl } });
}
