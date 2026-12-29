import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { dateIn } from "~/features/meetup/calendar";
import { answersOf } from "~/features/organise/meetup-answers";
import { MeetupForm } from "~/features/organise/meetup-form";
import { editMeetupPath, managePath } from "~/features/organise/organise";
import { openOrganiser, toMeetup } from "~/features/organise/organise.server";
import { saveMeetup } from "~/features/organise/save-meetup.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/edit-meetup";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const organiser = openOrganiser(request, context.get(configContext));
  const { headers } = organiser;
  const [choices, event] = await Promise.all([organiser.choices(), organiser.event(id)]);
  for (const answer of [choices, event]) {
    if (answer.ok) continue;
    if (answer.reason === "signedOut") return organiser.signIn(editMeetupPath(id));
    if (answer.reason === "notFound") throw data(null, { status: 404, headers });
  }
  if (!choices.ok || !event.ok) return data({ form: null, id }, { status: 503, headers });

  const { stage } = toMeetup(event.value);
  if (stage === "past" || stage === "cancelled") return redirect(managePath(id), { headers });
  const { chapters, venues, topics, team } = choices.value;
  const form = {
    chapters,
    venues,
    topics,
    team,
    answers: answersOf(event.value),
    posterUrl: event.value.coverImageUrl,
    today: dateIn(new Date().toISOString()),
  };
  return data({ form, id }, { headers });
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const organiser = openOrganiser(request, context.get(configContext));
  const form = await request.formData();
  return saveMeetup(form, organiser, (answers) => organiser.update(id, answers));
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Edit meetup", "Change an Android254 meetup."),
    { name: "robots", content: "noindex" },
  ];
}

export default function EditMeetupRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { form, id } = loaderData;
  if (!form) return <Unavailable title="Couldn’t open the meetup" retry={editMeetupPath(id)} />;
  return (
    <MeetupForm
      {...form}
      title="Edit meetup"
      intro="People who RSVP’d aren’t told about changes, so let them know if the date or place moves."
      back={{ to: managePath(id), label: "The meetup" }}
      action={editMeetupPath(id)}
      save="Save changes"
      result={actionData}
    />
  );
}
