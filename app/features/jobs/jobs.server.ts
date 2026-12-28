import { redirect } from "react-router";
import { callApi, openApi, type ApiFailure, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { createPublicSupabase } from "~/core/supabase.server";
import type { Topic } from "~/features/topics/topics";
import { sharedTopics } from "~/features/topics/topics.server";
import { employmentTypes, workModes, type Job, type JobSearch, type SaveIntent } from "./jobs";

const UNAVAILABLE: ApiFailure = { ok: false, reason: "unavailable", field: null };
const SAVED_PAGE = 100;
const SAVED_PAGES_MAX = 5;

export type JobPage = { items: Job[]; nextCursor: string | null; totalCount: number };

// Anyone can read jobs, and only members can save them. Return `headers` with the response, or
// refreshed sessions are lost.
export function openJobs(request: Request, config: SiteConfig) {
  const { headers, call } = openApi(request, config);
  const client = config.supabase && createPublicSupabase(config.supabase);
  const read = <T>(path: string): Promise<ApiResult<T>> =>
    client ? callApi<T>(client, path) : Promise.resolve(UNAVAILABLE);

  const search = (
    { query, where, type }: JobSearch,
    topicIds: readonly string[],
    cursor: string | null,
    limit = 20,
  ) => {
    const params = new URLSearchParams({ limit: String(limit), ...(query && { q: query }) });
    const mode = workModes.find(({ value }) => value === where);
    const employment = employmentTypes.find(({ value }) => value === type);
    if (mode) params.set("workMode", mode.api);
    if (employment) params.set("employmentType", employment.api);
    for (const id of topicIds) params.append("topic", id);
    if (cursor) params.set("cursor", cursor);
    return read<JobPage>(`jobs?${params}`);
  };

  return {
    headers,
    search,
    // The API only lists the IDs of saved jobs, so this looks for them in the search.
    async searchSaved(
      wanted: JobSearch,
      topicIds: readonly string[],
      savedIds: readonly string[],
    ): Promise<ApiResult<JobPage>> {
      const items: Job[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < SAVED_PAGES_MAX && items.length < savedIds.length; page++) {
        const found = await search(wanted, topicIds, cursor, SAVED_PAGE);
        if (!found.ok) return found;
        items.push(...found.value.items.filter(({ id }) => savedIds.includes(id)));
        cursor = found.value.nextCursor;
        if (!cursor) break;
      }
      return { ok: true, value: { items, nextCursor: null, totalCount: items.length } };
    },
    find: (id: string) => read<Job>(`jobs/${encodeURIComponent(id)}`),
    topics: (): Promise<ApiResult<Topic[]>> =>
      sharedTopics(() => read<{ items: Topic[] }>("topics")),
    viewer: () => call<{ topicIds: string[] }>("me"),
    savedIds: () => call<{ items: string[] }>("me/saved-jobs"),
    requests: () => call<{ received: unknown[] }>("me/connection-requests"),
    change: (id: string, intent: SaveIntent) =>
      call(`me/saved-jobs/${encodeURIComponent(id)}`, {
        method: intent === "save" ? "PUT" : "DELETE",
      }),
    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}
