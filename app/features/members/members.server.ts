import { redirect } from "react-router";
import { callApi, type ApiFailure, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { createSupabase } from "~/core/supabase.server";
import { hasSession } from "~/core/viewer.server";
import type { Chapter } from "~/features/profile/settings";
import type { Topic } from "~/features/topics/topics";
import { sharedTopics } from "~/features/topics/topics.server";
import type { Member, MemberSearch, MemberTalk } from "./members";

const TIMEOUT_MILLIS = 3_000;
const SIGNED_OUT: ApiFailure = { ok: false, reason: "signedOut", field: null };

type Page = { items: Member[]; nextCursor: string | null };

// Return `headers` with the response, or refreshed sessions are lost.
export function openMembers(request: Request, config: SiteConfig) {
  const supabase = config.supabase && hasSession(request) ? createSupabase(request, config) : null;
  const headers = supabase?.headers ?? new Headers();
  const call = <T>(path: string, method: "GET" | "POST" = "GET"): Promise<ApiResult<T>> =>
    supabase ? callApi<T>(supabase.client, path, { method }) : Promise.resolve(SIGNED_OUT);
  const member = (id: string) => `members/${encodeURIComponent(id)}`;

  return {
    headers,
    viewer: () => call<Member>("me"),
    topics: (): Promise<ApiResult<Topic[]>> =>
      sharedTopics(() => call<{ items: Topic[] }>("topics")),
    chapters: () => call<{ items: Chapter[] }>("chapters"),
    suggestions: () => call<{ items: Member[] }>("me/suggested-members"),
    search: ({ query, filter }: MemberSearch, cursor: string | null) => {
      const params = new URLSearchParams({
        ...(query && { q: query }),
        ...(filter === "work" && { openToWork: "true" }),
        ...(filter !== "work" && filter !== "everyone" && { tag: filter }),
        ...(cursor && { cursor }),
      });
      return call<Page>(`members/directory?${params}`);
    },
    find: (id: string) => call<Member>(member(id)),
    talks: (id: string) => call<{ items: MemberTalk[] }>(`${member(id)}/talks`),
    askToMentor: (id: string) => call<null>(`${member(id)}/mentorship-requests`, "POST"),

    // The API has no way to ask this. Members can only read requests they sent or received.
    async hasAskedToMentor(id: string): Promise<boolean> {
      if (!supabase) return false;
      const { data, error } = await supabase.client
        .from("mentorship_requests")
        .select("mentor_id")
        .eq("mentor_id", id)
        .limit(1)
        .abortSignal(AbortSignal.timeout(TIMEOUT_MILLIS));
      if (error) {
        console.error(
          JSON.stringify({ message: "Couldn't load the mentorship request", error: error.message }),
        );
      }
      return (data ?? []).length > 0;
    },

    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}
