import { data, redirect, useRouteLoaderData } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { safeReturnPath } from "~/core/return-path";
import { groupNotifications, notificationsPath } from "~/features/notifications/notifications";
import { NotificationsPage } from "~/features/notifications/notifications-page";
import { openNotifications } from "~/features/notifications/notifications.server";
import { orFailed } from "~/features/profile/or-failed";
import type { loader as rootLoader } from "~/root";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/notifications";

export const handle: PageHandle = { hideFooter: true };

const pagePath = (cursor: string | null) =>
  cursor ? `${notificationsPath}?${new URLSearchParams({ cursor })}` : notificationsPath;

const signIn = (returnTo: string, headers: Headers) =>
  redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers });

export async function loader({ request, context }: Route.LoaderArgs) {
  const cursor = new URL(request.url).searchParams.get("cursor");
  const { headers, ...notifications } = openNotifications(request, context.get(configContext));
  const path = pagePath(cursor);
  const page = await notifications.list(cursor);
  if (page.ok) {
    const { items, nextCursor } = page.value;
    return data(
      {
        groups: groupNotifications(items, new Date()),
        path,
        isFirstPage: !cursor,
        olderPath: nextCursor && pagePath(nextCursor),
      },
      { headers },
    );
  }
  if (page.reason === "signedOut") return signIn(path, headers);
  // An address that was changed by hand.
  if (page.reason === "invalid" && cursor) return redirect(notificationsPath, { headers });
  return data({ groups: null, path }, { status: 503, headers });
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const to = safeReturnPath(form.get("to") ?? notificationsPath);
  const { headers, ...notifications } = openNotifications(request, context.get(configContext));
  const marked = await (form.get("intent") === "all"
    ? notifications.markAllRead()
    : notifications.markRead(String(form.get("id") ?? "")));
  if (!marked.ok && marked.reason === "signedOut") return signIn(to, headers);
  // Someone opening one still gets there. It only stays unread.
  const isStaying = to.split("?")[0] === notificationsPath;
  if (!marked.ok && marked.reason !== "notFound" && isStaying) {
    return data({ problem: "failed" as const }, { status: 503, headers });
  }
  return redirect(to, { headers });
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Notifications", "Reminders and changes to your Android254 events."),
    { name: "robots", content: "noindex" },
  ];
}

export default function NotificationsRoute({ loaderData, actionData }: Route.ComponentProps) {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  if (!loaderData.groups) {
    return <Unavailable title="Couldn’t load your notifications" retry={loaderData.path} />;
  }
  return (
    <NotificationsPage
      {...loaderData}
      unreadCount={root?.viewer?.unreadCount ?? 0}
      failed={Boolean(actionData)}
    />
  );
}
