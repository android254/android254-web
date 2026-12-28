import { data, redirect, useRouteLoaderData } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { firstNameOf } from "~/core/viewer";
import { sentTalkOf } from "~/features/speak/talk-draft";
import { talksPath } from "~/features/speak/talk-steps";
import { TalkSubmitted } from "~/features/speak/talk-submitted";
import { openTalks, talkIdIn } from "~/features/speak/talks.server";
import type { loader as rootLoader } from "~/root";
import type { PageHandle } from "~/shell/page-handle";
import type { Route } from "./+types/talk-submitted";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const id = talkIdIn(request);
  const found = id ? await talks.load(id) : null;
  if (!found?.ok || found.value.status.type !== "SUBMITTED")
    return redirect(talksPath, { headers });
  return data({ talk: found.value }, { headers });
}

// The browser still has the talk it just sent.
export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  const talk = sentTalkOf(new URL(request.url).searchParams.get("talk"));
  return talk ? { talk } : serverLoader();
}

export function meta() {
  return [
    ...pageMeta("Talk submitted", "Your talk is with the Android254 community leads."),
    { name: "robots", content: "noindex" },
  ];
}

export default function TalkSubmittedRoute({ loaderData: { talk } }: Route.ComponentProps) {
  const viewer = useRouteLoaderData<typeof rootLoader>("root")?.viewer;
  return <TalkSubmitted firstName={firstNameOf(viewer?.name ?? "")} talk={talk} />;
}
