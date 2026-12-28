import { data, redirect, useSearchParams, type ShouldRevalidateFunctionArgs } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { MyTalks } from "~/features/speak/my-talks";
import { talksPath } from "~/features/speak/talk-steps";
import { openTalks } from "~/features/speak/talks.server";
import { finishSaving } from "~/features/speak/talk-draft";
import type { PageHandle } from "~/shell/page-handle";
import type { Route } from "./+types/my-talks";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const [mine, topics] = await Promise.all([talks.list(), talks.topics()]);
  if (mine.ok) {
    return data(
      {
        talks: mine.value.items,
        // Without them, the page only leaves out the tracks.
        topics: topics.ok ? topics.value.items : [],
        newTalkId: crypto.randomUUID(),
      },
      { headers },
    );
  }
  if (mine.reason === "signedOut") {
    return redirect(`/sign-in?${new URLSearchParams({ returnTo: talksPath })}`, { headers });
  }
  return data({ talks: null, topics: [], newTalkId: "" }, { status: 503, headers });
}

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  await finishSaving();
  return serverLoader();
}

// Every talk is already here, so opening one is instant. "Try again" has the same address, and loads.
export function shouldRevalidate({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) {
  return currentUrl.href === nextUrl.href;
}

export function meta() {
  return [
    ...pageMeta("My talks", "Your drafts and the talks you’ve sent to Android254."),
    { name: "robots", content: "noindex" },
  ];
}

export default function MyTalksRoute({ loaderData }: Route.ComponentProps) {
  const [search] = useSearchParams();
  return <MyTalks {...loaderData} openId={search.get("talk")} />;
}
