import { data, redirect, useSearchParams, type ShouldRevalidateFunctionArgs } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { openSavedSessions } from "~/features/saving/saved-sessions.server";
import type { DeleteProblem } from "~/features/speak/delete-talk";
import { MyTalks } from "~/features/speak/my-talks";
import { sessionIdOf } from "~/features/speak/talk";
import { talksPath } from "~/features/speak/talk-steps";
import { openTalks, talkIdIn } from "~/features/speak/talks.server";
import { dropDraft, finishSaving } from "~/features/speak/talk-draft";
import type { PageHandle } from "~/shell/page-handle";
import type { Route } from "./+types/my-talks";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const [mine, topics] = await Promise.all([talks.list(), talks.topics()]);
  if (mine.ok) {
    const sessionIds = mine.value.items.flatMap((talk) => sessionIdOf(talk) ?? []);
    const saved = openSavedSessions(request, context.get(configContext));
    return data(
      {
        talks: mine.value.items,
        // Without them, the page only leaves out the tracks.
        topics: topics.ok ? topics.value.items : [],
        saveCounts: await saved.counts(sessionIds),
        newTalkId: crypto.randomUUID(),
        now: Date.now(),
      },
      { headers },
    );
  }
  if (mine.reason === "signedOut") {
    return redirect(`/sign-in?${new URLSearchParams({ returnTo: talksPath })}`, { headers });
  }
  return data(
    { talks: null, topics: [], saveCounts: {}, newTalkId: "", now: 0 },
    { status: 503, headers },
  );
}

export async function action({ request, context }: Route.ActionArgs) {
  const id = talkIdIn(request);
  if (!id || (await request.formData()).get("intent") !== "delete") return redirect(talksPath);
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const removed = await talks.remove(id);
  if (removed.ok) return redirect(talksPath, { headers });
  const problem: DeleteProblem =
    removed.reason === "conflict"
      ? "accepted"
      : removed.reason === "signedOut"
        ? "signedOut"
        : "failed";
  return data({ id, problem }, { status: 503, headers });
}

export async function clientAction({ request, serverAction }: Route.ClientActionArgs) {
  const id = new URL(request.url).searchParams.get("talk") ?? "";
  // A save that finishes later would bring the talk back.
  await finishSaving();
  try {
    return await serverAction();
  } catch (error) {
    // The redirect after a delete.
    if (error instanceof Response) dropDraft(id);
    // The status stops the page from loading again, which would fail too.
    if (error instanceof TypeError)
      return data({ id, problem: "failed" as const }, { status: 503 });
    throw error;
  }
}

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  await finishSaving();
  return serverLoader();
}

// Every talk is already here, so opening one is instant. Deleting one, or "Try again", which has the
// same address, loads them again.
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  actionResult,
}: ShouldRevalidateFunctionArgs) {
  // A failed delete only shows its message.
  if (formMethod === "POST") return !actionResult;
  return currentUrl.href === nextUrl.href;
}

export function meta() {
  return [
    ...pageMeta("My talks", "Your drafts and the talks you’ve sent to Android254."),
    { name: "robots", content: "noindex" },
  ];
}

export default function MyTalksRoute({ loaderData, actionData }: Route.ComponentProps) {
  const [search] = useSearchParams();
  const openId = search.get("talk");
  const deleteProblem = actionData?.id === openId ? actionData?.problem : undefined;
  return <MyTalks {...loaderData} openId={openId} deleteProblem={deleteProblem} />;
}
