import { data, useSearchParams } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { profilePath } from "~/features/profile/profile";
import { ProfilePage } from "~/features/profile/profile-page";
import { openProfile } from "~/features/profile/profile.server";
import type { PageHandle } from "~/shell/page-handle";
import { SignOutButton } from "~/shell/sign-out-form";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/profile";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const [me, topics, talks] = await Promise.all([
    profile.load(),
    profile.topics(),
    profile.talks(),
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
    },
    { headers },
  );
}

export function meta() {
  return [
    ...pageMeta("Your profile", "Your Android254 profile, topics and talks."),
    { name: "robots", content: "noindex" },
  ];
}

export default function ProfileRoute({ loaderData }: Route.ComponentProps) {
  const updated = useSearchParams()[0].get("updated");
  if (!loaderData.profile)
    return <Unavailable title="Couldn’t load your profile" retry={profilePath} />;
  return (
    <ProfilePage
      {...loaderData}
      updated={updated === "profile" || updated === "topics" ? updated : undefined}
      signOut={<SignOutButton />}
    />
  );
}
