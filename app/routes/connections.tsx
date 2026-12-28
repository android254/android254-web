import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { connectionsPath, toRequestRow } from "~/features/members/connections";
import { ConnectionsPage } from "~/features/members/connections-page";
import { toRow } from "~/features/members/members";
import { openMembers } from "~/features/members/members.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/connections";

export const handle: PageHandle = { hideFooter: true };

const pagePath = (cursor: string | null) =>
  cursor ? `${connectionsPath}?${new URLSearchParams({ cursor })}` : connectionsPath;

export async function loader({ request, context }: Route.LoaderArgs) {
  const cursor = new URL(request.url).searchParams.get("cursor");
  const { headers, ...members } = openMembers(request, context.get(configContext));
  const [viewer, page, requests, topics] = await Promise.all([
    members.viewer(),
    members.connections(cursor),
    cursor ? null : members.requests(),
    members.topics(),
  ]);
  if (!viewer.ok || !page.ok) {
    if ([viewer, page].some((result) => !result.ok && result.reason === "signedOut")) {
      return members.signIn(pagePath(cursor));
    }
    // An address that was changed by hand.
    if (!page.ok && page.reason === "invalid" && cursor) {
      return redirect(connectionsPath, { headers });
    }
    return data({ connections: null, path: pagePath(cursor) }, { status: 503, headers });
  }

  const names = topics.ok ? topics.value : [];
  const now = new Date();
  const { items, nextCursor } = page.value;
  return data(
    {
      requests: requests?.ok
        ? {
            received: requests.value.received.map((one) =>
              toRequestRow(one, viewer.value, names, now),
            ),
            sentCount: requests.value.sentCount,
          }
        : null,
      connections: items.map(({ member }) => toRow(member, viewer.value, names)),
      isFirstPage: !cursor,
      nextPath: nextCursor && pagePath(nextCursor),
    },
    { headers },
  );
}

export function meta() {
  return [
    ...pageMeta("Connections", "Your Android254 connections and requests."),
    { name: "robots", content: "noindex" },
  ];
}

export default function ConnectionsRoute({ loaderData }: Route.ComponentProps) {
  if (!loaderData.connections) {
    return <Unavailable title="Couldn’t load your connections" retry={loaderData.path} />;
  }
  return <ConnectionsPage {...loaderData} />;
}
