import { data, redirect, useSearchParams } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { toAgenda } from "~/features/organise/agenda.server";
import { MeetupPage, type Done } from "~/features/organise/meetup-page";
import {
  managePath,
  meetupActions,
  organisePath,
  type MeetupAction,
  type MeetupActionResult,
} from "~/features/organise/organise";
import { openOrganiser, toMeetup } from "~/features/organise/organise.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/manage-meetup";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const organiser = openOrganiser(request, context.get(configContext));
  const { headers } = organiser;
  const [event, sessions] = await Promise.all([organiser.event(id), organiser.sessions(id)]);
  if (event.ok) {
    const programme = sessions.ok && { event: event.value, sessions: sessions.value.items };
    const agenda = programme ? toAgenda(programme, new Date()) : null;
    return data({ meetup: toMeetup(event.value), agenda, id }, { headers });
  }
  if (event.reason === "signedOut") return organiser.signIn(managePath(id));
  if (event.reason === "notFound") throw data(null, { status: 404, headers });
  return data({ meetup: null, agenda: null, id }, { status: 503, headers });
}

const doneBy: Record<MeetupAction, Done | null> = {
  publish: "published",
  announce: "announced",
  cancel: "cancelled",
  remove: null,
};

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const intent = (await request.formData()).get("intent");
  const asked = meetupActions.find((name) => name === intent);
  if (!asked) return redirect(managePath(id));
  const organiser = openOrganiser(request, context.get(configContext));
  const { headers } = organiser;

  const result = await organiser[asked](id);
  if (!result.ok) {
    const problem =
      result.reason === "signedOut"
        ? "signedOut"
        : result.reason === "unavailable"
          ? "failed"
          : "refused";
    return data<MeetupActionResult>({ action: asked, problem }, { status: 409, headers });
  }
  const done = doneBy[asked];
  if (!done) return redirect(`${organisePath}?removed`, { headers });
  const search = new URLSearchParams({ done });
  if (typeof result.value === "object" && result.value && "notifiedCount" in result.value) {
    search.set("notified", String(result.value.notifiedCount));
  }
  return redirect(`${managePath(id)}?${search}`, { headers });
}

export async function clientAction({ request, serverAction }: Route.ClientActionArgs) {
  const intent = (await request.clone().formData()).get("intent");
  const asked = meetupActions.find((name) => name === intent) ?? "publish";
  return orFailed(serverAction(), { action: asked });
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    ...pageMeta(loaderData?.meetup?.title ?? "Your meetup", "Manage an Android254 meetup."),
    { name: "robots", content: "noindex" },
  ];
}

const dones: readonly Done[] = ["saved", "posterFailed", "published", "announced", "cancelled"];

export default function ManageMeetupRoute({ loaderData, actionData }: Route.ComponentProps) {
  const [search] = useSearchParams();
  const { meetup, agenda, id } = loaderData;
  if (!meetup) return <Unavailable title="Couldn’t load the meetup" retry={managePath(id)} />;
  return (
    <MeetupPage
      meetup={meetup}
      agenda={agenda}
      done={dones.find((done) => done === search.get("done"))}
      notified={Number(search.get("notified")) || 0}
      result={actionData}
    />
  );
}
