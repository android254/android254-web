import { data } from "react-router";
import type { ApiResult } from "~/core/api.server";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { problemOf } from "~/features/editing/problems";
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
  const [me, chapters, notifications, blocked] = await Promise.all([
    profile.load(),
    profile.chapters(),
    profile.notifications(),
    profile.blocked(),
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
      blocked: blocked.ok
        ? blocked.value.items.map(({ id, displayName, avatarUrl }) => ({
            id,
            displayName,
            avatarUrl,
          }))
        : null,
    },
    { headers },
  );
}

async function save(
  form: FormData,
  profile: Omit<ReturnType<typeof openProfile>, "headers">,
): Promise<{ group: SettingsGroup; saved: ApiResult<unknown> }> {
  switch (form.get("group")) {
    case "chapter":
      return {
        group: "chapter",
        saved: await profile.saveChapter(String(form.get("chapterId") ?? "")),
      };
    case "blocked": {
      const removed = await profile.unblock(String(form.get("memberId") ?? ""));
      // Not found is someone who was already unblocked, such as in another tab.
      const isGone = !removed.ok && removed.reason === "notFound";
      return { group: "blocked", saved: isGone ? { ok: true, value: null } : removed };
    }
    default:
      return {
        group: "notifications",
        saved: await profile.saveNotifications(readNotifications(form)),
      };
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const { group, saved } = await save(form, profile);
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
