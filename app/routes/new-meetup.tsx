import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { dateIn } from "~/features/meetup/calendar";
import { blankMeetup, copyOf, removesPoster } from "~/features/organise/meetup-answers";
import { MeetupForm } from "~/features/organise/meetup-form";
import { copyMeetupPath, newMeetupPath, organisePath } from "~/features/organise/organise";
import { openOrganiser } from "~/features/organise/organise.server";
import { saveMeetup } from "~/features/organise/save-meetup.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/new-meetup";

export const handle: PageHandle = { hideFooter: true };

// The meetup in the address, to start from a copy of it.
const pathFor = (from: string | null) => (from ? copyMeetupPath(from) : newMeetupPath);

export async function loader({ request, url, context }: Route.LoaderArgs) {
  const organiser = openOrganiser(request, context.get(configContext));
  const { headers } = organiser;
  const from = url.searchParams.get("from");
  const [choices, original] = await Promise.all([
    organiser.choices(),
    from ? organiser.event(from) : null,
  ]);
  for (const answer of [choices, original]) {
    if (!answer || answer.ok) continue;
    if (answer.reason === "signedOut") return organiser.signIn(pathFor(from));
    if (answer.reason === "notFound") throw data(null, { status: 404, headers });
  }
  if (!choices.ok || (original && !original.ok)) {
    return data({ form: null, from }, { status: 503, headers });
  }

  const { homeChapterId, ...lists } = choices.value;
  const onlyChapter = lists.chapters.length === 1 ? lists.chapters[0]?.id : undefined;
  const answers = original
    ? copyOf(original.value)
    : blankMeetup(homeChapterId ?? onlyChapter ?? "", lists.venues.length > 0);
  const form = {
    ...lists,
    answers,
    posterUrl: original?.value.coverImageUrl ?? null,
    today: dateIn(new Date().toISOString()),
    draftKey: crypto.randomUUID(),
  };
  return data({ form, from }, { headers });
}

export async function action({ request, url, context }: Route.ActionArgs) {
  const organiser = openOrganiser(request, context.get(configContext));
  const form = await request.formData();
  const draftKey = String(form.get("draftKey") ?? "");
  // The backend copies the poster too, unless it was taken out.
  const copiedFrom = removesPoster(form) ? null : url.searchParams.get("from");
  return saveMeetup(form, organiser, (answers) => organiser.create(answers, copiedFrom, draftKey));
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("New meetup", "Create an Android254 meetup."),
    { name: "robots", content: "noindex" },
  ];
}

export default function NewMeetupRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { form, from } = loaderData;
  if (!form) return <Unavailable title="Couldn’t open the form" retry={pathFor(from)} />;
  return (
    <MeetupForm
      {...form}
      title={from ? "Copy a meetup" : "New meetup"}
      intro={
        from
          ? "Pick a new date and change what’s different. It’s saved as a draft."
          : "It’s saved as a draft, so you can check it before you publish it."
      }
      back={{ to: organisePath, label: "Your meetups" }}
      action={pathFor(from)}
      save="Save draft"
      isCopy={from !== null}
      result={actionData}
    />
  );
}
