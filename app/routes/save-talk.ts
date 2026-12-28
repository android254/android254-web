import { configContext } from "~/core/config.server";
import type { SaveRequest, SaveResult } from "~/features/speak/talk-draft";
import { openTalks, talkIdIn } from "~/features/speak/talks.server";
import type { Route } from "./+types/save-talk";

// Where the browser saves the open draft: features/speak/talk-draft.ts.
export async function action({ request, context }: Route.ActionArgs) {
  const id = talkIdIn(request);
  if (!id) return new Response(null, { status: 400 });
  const { answers, submit, isSent } = (await request.json()) as SaveRequest;
  const talks = openTalks(request, context.get(configContext));
  const reply = (result: SaveResult) => Response.json(result, { headers: talks.headers });

  if (Object.keys(answers).length > 0) {
    const saved = await talks.save(id, answers, isSent);
    if (!saved.ok) return reply(saved);
  }
  if (!submit) return reply({ ok: true });

  const submitted = await talks.submit(id);
  return reply(submitted.ok ? { ok: true } : submitted);
}
