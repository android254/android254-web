import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { loadViewer } from "~/core/viewer.server";
import { SpeakPage } from "~/features/speak/speak-page";
import { TalkForm } from "~/features/speak/talk-form";
import { talkSteps } from "~/features/speak/talk-steps";
import { AndroidApp, IosApp } from "~/shell/get-app";
import type { Route } from "./+types/talk-form";

const stepAt = (name: string) => talkSteps.find((step) => step.path === `/speak/${name}`);

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const step = stepAt(params.step);
  if (!step) throw data(null, { status: 404 });
  const config = context.get(configContext);
  const { viewer, headers } = await loadViewer(request, config);
  if (!viewer) {
    return redirect(`/sign-in?${new URLSearchParams({ returnTo: step.path })}`, { headers });
  }
  return data({ playStoreUrl: config.playStoreUrl }, { headers });
}

export function meta({ params }: Route.MetaArgs) {
  const label = stepAt(params.step)?.label;
  return [
    ...pageMeta(
      label ? `Submit a talk: ${label}` : "Submit a talk",
      "Pitch a talk for an Android254 meetup.",
    ),
    { name: "robots", content: "noindex" },
  ];
}

export default function TalkFormRoute({ params, loaderData }: Route.ComponentProps) {
  const step = stepAt(params.step);
  if (!step) return null;
  return (
    <SpeakPage
      apps={
        <>
          <AndroidApp playStoreUrl={loaderData.playStoreUrl} emphasis="outlined" />
          <IosApp />
        </>
      }
    >
      <TalkForm step={step} />
    </SpeakPage>
  );
}
