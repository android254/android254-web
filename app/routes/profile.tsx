import { data, redirect, useSearchParams } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/features/profile/or-failed";
import { problemOf } from "~/features/profile/problems";
import { profilePath } from "~/features/profile/profile";
import { readVisibility, toVisibilityUpdate } from "~/features/profile/profile-answers";
import { ProfilePage } from "~/features/profile/profile-page";
import { openProfile } from "~/features/profile/profile.server";
import type { SaveResult } from "~/features/profile/autosave-section";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/profile";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const [me, topics, talks, activity, chapters] = await Promise.all([
    profile.load(),
    profile.topics(),
    profile.talks(),
    profile.activity(),
    profile.chapters(),
  ]);
  if (!me.ok) {
    if (me.reason === "signedOut") return profile.signIn(profilePath);
    return data({ profile: null }, { status: 503, headers });
  }
  return data(
    {
      profile: me.value,
      topics: topics.ok ? topics.value : [],
      talks: talks.ok ? talks.value.items : null,
      activity: activity.ok ? activity.value : null,
      chapters: chapters.ok ? chapters.value.items : [],
    },
    { headers },
  );
}

// The switches. Without scripts they're sent with a button, and the page loads again.
export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const answer = (result: SaveResult, status = 200) =>
    data<SaveResult>(result, { status, headers });

  const me = await profile.load();
  if (!me.ok) return answer({ problem: problemOf(me.reason) }, 503);
  const saved = await profile.save(toVisibilityUpdate(me.value, readVisibility(form)));
  if (!saved.ok) return answer({ problem: problemOf(saved.reason) }, 503);
  if (form.has("intent")) return redirect(`${profilePath}?updated=profile`, { headers });
  return answer({ saved: true });
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Your profile", "Your Android254 profile, topics and talks."),
    { name: "robots", content: "noindex" },
  ];
}

export default function ProfileRoute({ loaderData, actionData }: Route.ComponentProps) {
  const updated = useSearchParams()[0].get("updated");
  if (!loaderData.profile)
    return <Unavailable title="Couldn’t load your profile" retry={profilePath} />;
  return (
    <ProfilePage
      {...loaderData}
      updated={updated === "profile" || updated === "topics" ? updated : undefined}
      result={actionData}
    />
  );
}
