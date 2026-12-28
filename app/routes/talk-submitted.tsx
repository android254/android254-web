import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { firstNameOf } from "~/core/viewer";
import { loadViewer } from "~/core/viewer.server";
import { SpeakPage } from "~/features/speak/speak-page";
import { talksPath } from "~/features/speak/talk-steps";
import { sentTalkOf } from "~/features/speak/talk-draft";
import { TalkSubmitted } from "~/features/speak/talk-submitted";
import { openTalks, talkIdIn } from "~/features/speak/talks.server";
import { BothApps } from "~/shell/get-app";
import type { Route } from "./+types/talk-submitted";

export async function loader({ request, context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const talks = openTalks(request, config);
  const id = talkIdIn(request);
  const found = id ? await talks.load(id) : null;
  if (!found?.ok || found.value.status.type !== "SUBMITTED") {
    return redirect(talksPath, { headers: talks.headers });
  }
  const { viewer } = await loadViewer(request, config);
  return data(
    { firstName: firstNameOf(viewer?.name ?? ""), playStoreUrl: config.playStoreUrl },
    { headers: talks.headers },
  );
}

// Submitting already answered with everything this page shows.
export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  return sentTalkOf(new URL(request.url).searchParams.get("talk")) ?? serverLoader();
}

export function meta() {
  return [
    ...pageMeta("Talk submitted", "Your talk is with the Android254 community leads."),
    { name: "robots", content: "noindex" },
  ];
}

export default function TalkSubmittedRoute({ loaderData }: Route.ComponentProps) {
  return (
    <SpeakPage stage={1} apps={<BothApps playStoreUrl={loaderData.playStoreUrl} />}>
      <TalkSubmitted firstName={loaderData.firstName} />
    </SpeakPage>
  );
}
