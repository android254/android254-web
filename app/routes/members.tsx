import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import {
  isSearching,
  membersPath,
  readSearch,
  searchPath,
  toRow,
} from "~/features/members/members";
import { MembersPage } from "~/features/members/members-page";
import { openMembers } from "~/features/members/members.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/members";

const SUGGESTIONS_SHOWN = 4;

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const search = readSearch(params);
  const cursor = params.get("cursor");
  const path = searchPath(search, cursor);
  const showsSuggestions = !cursor && !isSearching(search);
  const { headers, ...members } = openMembers(request, context.get(configContext));
  const [viewer, page, suggestions, topics, requests] = await Promise.all([
    members.viewer(),
    members.search(search, cursor),
    showsSuggestions ? members.suggestions() : null,
    members.topics(),
    members.requests(),
  ]);
  if (!viewer.ok || !page.ok) {
    if ([viewer, page].some((result) => !result.ok && result.reason === "signedOut")) {
      return members.signIn(path);
    }
    // An address that was changed by hand.
    if (!page.ok && page.reason === "invalid" && cursor) {
      return redirect(searchPath(search), { headers });
    }
    return data({ members: null, path }, { status: 503, headers });
  }

  const names = topics.ok ? topics.value : [];
  const suggested = (suggestions?.ok ? suggestions.value.items : [])
    .filter(({ topicIds }) => topicIds.some((id) => viewer.value.topicIds.includes(id)))
    .slice(0, SUGGESTIONS_SHOWN);
  const { items, nextCursor } = page.value;
  return data(
    {
      search,
      suggested: suggested.map((member) => toRow(member, viewer.value, names)),
      members: items
        .filter(({ id }) => !suggested.some((member) => member.id === id))
        .map((member) => toRow(member, viewer.value, names)),
      isFirstPage: !cursor,
      nextPath: nextCursor && searchPath(search, nextCursor),
      isListed: viewer.value.showInNetwork,
      hasTopics: viewer.value.topicIds.length > 0,
      hasBlocked: params.has("blocked"),
      requestCount: requests.ok ? requests.value.received.length : 0,
    },
    { headers },
  );
}

export function meta() {
  return [
    ...pageMeta("Community", "Find Android254 members by name, role or topic."),
    { name: "robots", content: "noindex" },
  ];
}

export default function MembersRoute({ loaderData }: Route.ComponentProps) {
  if (!loaderData.members) {
    return <Unavailable title="Couldn’t load the members" retry={loaderData.path ?? membersPath} />;
  }
  return <MembersPage {...loaderData} />;
}
