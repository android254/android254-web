import { data, redirect, useRouteLoaderData } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { MyTalks } from "~/features/speak/my-talks";
import { talksPath } from "~/features/speak/talk-steps";
import { openTalks } from "~/features/speak/talks.server";
import { finishSaving } from "~/features/speak/talk-draft";
import type { loader as rootLoader } from "~/root";
import type { PageHandle } from "~/shell/page-handle";
import type { Route } from "./+types/my-talks";

export const handle: PageHandle = { standalone: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const mine = await talks.list();
  if (mine.ok) {
    return data({ talks: mine.value.items, newTalkId: crypto.randomUUID() }, { headers });
  }
  if (mine.reason === "signedOut") {
    return redirect(`/sign-in?${new URLSearchParams({ returnTo: talksPath })}`, { headers });
  }
  return data({ talks: null, newTalkId: "" }, { status: 503, headers });
}

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  await finishSaving();
  return serverLoader();
}

export function meta() {
  return [
    ...pageMeta("My talks", "Your drafts and the talks you’ve sent to Android254."),
    { name: "robots", content: "noindex" },
  ];
}

export default function MyTalksRoute({ loaderData: { talks, newTalkId } }: Route.ComponentProps) {
  const viewer = useRouteLoaderData<typeof rootLoader>("root")?.viewer ?? null;
  return <MyTalks viewer={viewer} talks={talks} newTalkId={newTalkId} />;
}
