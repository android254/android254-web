import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { isSearching, MY_TOPICS, readSearch, searchPath, toJobRow } from "~/features/jobs/jobs";
import { JobsPage } from "~/features/jobs/jobs-page";
import { openJobs } from "~/features/jobs/jobs.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/jobs";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const search = readSearch(params);
  const cursor = params.get("cursor");
  const { headers, ...jobs } = openJobs(request, context.get(configContext));
  const unavailable = () =>
    data({ jobs: null, path: searchPath(search, cursor) }, { status: 503, headers });

  // Only a search for the member's own topics or saved jobs has to wait for these.
  const about = Promise.all([jobs.viewer(), jobs.savedIds(), jobs.requests(), jobs.topics()]);
  const followedIds = async () => {
    const [viewer, , , topics] = await about;
    const shared = topics.ok ? topics.value : [];
    return viewer.ok
      ? shared.map(({ id }) => id).filter((id) => viewer.value.topicIds.includes(id))
      : [];
  };
  const find = async () => {
    const topicIds =
      search.topic === MY_TOPICS ? await followedIds() : search.topic ? [search.topic] : [];
    if (!search.savedOnly) return jobs.search(search, topicIds, cursor);
    const [, saved] = await about;
    return saved.ok ? jobs.searchSaved(search, topicIds, saved.value.items) : saved;
  };
  const [[viewer, saved, requests, topics], page] = await Promise.all([about, find()]);

  if (!page.ok) {
    if (page.reason === "signedOut") return jobs.signIn(searchPath(search));
    // An address that was changed by hand, or a topic that was removed.
    if (page.reason === "invalid" && (cursor || search.topic)) {
      return redirect(searchPath({ ...search, topic: "" }), { headers });
    }
    return unavailable();
  }

  const now = new Date();
  const savedIds = saved.ok ? saved.value.items : [];
  const { items, nextCursor, totalCount } = page.value;
  const sharedTopics = topics.ok ? topics.value : [];
  return data(
    {
      search,
      jobs: items.map((job) => toJobRow(job, savedIds, now)),
      totalCount,
      isFirstPage: !cursor,
      nextPath: nextCursor && searchPath(search, nextCursor),
      topics: sharedTopics.map(({ id, name }) => ({ id, name })),
      member: viewer.ok
        ? {
            followsTopics: sharedTopics.some(({ id }) => viewer.value.topicIds.includes(id)),
            requestCount: requests.ok ? requests.value.received.length : 0,
          }
        : null,
    },
    { headers },
  );
}

export function meta({ loaderData }: Route.MetaArgs) {
  const isNarrowed =
    loaderData?.jobs && (isSearching(loaderData.search) || loaderData.search.savedOnly);
  return [
    ...pageMeta("Jobs", "Android and Kotlin jobs shared with the Android254 community."),
    ...(isNarrowed ? [{ name: "robots", content: "noindex" }] : []),
  ];
}

export default function JobsRoute({ loaderData }: Route.ComponentProps) {
  if (!loaderData.jobs) {
    return <Unavailable title="Couldn’t load the jobs" retry={loaderData.path} />;
  }
  return <JobsPage {...loaderData} />;
}
