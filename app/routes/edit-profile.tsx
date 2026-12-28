import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { EditProfile, type EditProfileResult } from "~/features/profile/edit-profile";
import { orFailed } from "~/features/profile/or-failed";
import { problemOf } from "~/features/profile/problems";
import { editProfilePath, profilePath } from "~/features/profile/profile";
import { answersOf, readProfile, toUpdate } from "~/features/profile/profile-answers";
import { openProfile } from "~/features/profile/profile.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/edit-profile";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const me = await profile.load();
  if (me.ok) return data({ answers: answersOf(me.value) }, { headers });
  if (me.reason === "signedOut") return profile.signIn(editProfilePath);
  return data({ answers: null }, { status: 503, headers });
}

export async function action({ request, context }: Route.ActionArgs) {
  const answers = readProfile(await request.formData());
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const stay = (result: EditProfileResult, status: number) =>
    data<EditProfileResult>({ answers, ...result }, { status, headers });

  // The latest one, so a change made in the app since this page opened isn't lost.
  const me = await profile.load();
  if (!me.ok) return stay({ problem: problemOf(me.reason) }, 503);
  const { update, errors } = toUpdate(me.value, answers);
  if (Object.keys(errors).length > 0) return stay({ errors }, 422);
  const saved = await profile.save(update);
  if (saved.ok) return redirect(`${profilePath}?updated=profile`, { headers });
  return stay({ problem: problemOf(saved.reason) }, 503);
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Edit profile", "Change your Android254 profile."),
    { name: "robots", content: "noindex" },
  ];
}

export default function EditProfileRoute({ loaderData, actionData }: Route.ComponentProps) {
  if (!loaderData.answers) {
    return <Unavailable title="Couldn’t load your profile" retry={editProfilePath} />;
  }
  return <EditProfile answers={loaderData.answers} result={actionData} />;
}
