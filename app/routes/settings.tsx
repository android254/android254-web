import { data } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/features/profile/or-failed";
import { problemOf } from "~/features/profile/problems";
import { openProfile } from "~/features/profile/profile.server";
import { readNotifications, settingsPath, type SettingsGroup } from "~/features/profile/settings";
import { SettingsPage, type SettingsResult } from "~/features/profile/settings-page";
import type { PageHandle } from "~/shell/page-handle";
import { SignOutButton } from "~/shell/sign-out-form";
import { ThemePicker } from "~/shell/theme-picker";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/settings";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const [me, chapters, notifications] = await Promise.all([
    profile.load(),
    profile.chapters(),
    profile.notifications(),
  ]);
  if (!me.ok) {
    if (me.reason === "signedOut") return profile.signIn(settingsPath);
    return data({ profile: null }, { status: 503, headers });
  }
  return data(
    {
      profile: me.value,
      chapters: chapters.ok ? chapters.value.items : null,
      notifications: notifications.ok ? notifications.value : null,
    },
    { headers },
  );
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const group: SettingsGroup = form.get("group") === "chapter" ? "chapter" : "notifications";
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const saved = await (group === "chapter"
    ? profile.saveChapter(String(form.get("chapterId") ?? ""))
    : profile.saveNotifications(readNotifications(form)));
  return data<SettingsResult>(
    saved.ok ? { group, saved: true } : { group, problem: problemOf(saved.reason) },
    { status: saved.ok ? 200 : 503, headers },
  );
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Settings", "Your Android254 notifications, chapter, theme and account."),
    { name: "robots", content: "noindex" },
  ];
}

export default function SettingsRoute({ loaderData, actionData }: Route.ComponentProps) {
  if (!loaderData.profile) {
    return <Unavailable title="Couldn’t load your settings" retry={settingsPath} />;
  }
  return (
    <SettingsPage
      {...loaderData}
      result={actionData}
      theme={<ThemePicker />}
      signOut={<SignOutButton />}
    />
  );
}
