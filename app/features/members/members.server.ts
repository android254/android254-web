import { redirect } from "react-router";
import { callApi, type ApiFailure, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { createSupabase } from "~/core/supabase.server";
import { hasSession } from "~/core/viewer.server";
import type { Chapter } from "~/features/profile/settings";
import type { Topic } from "~/features/topics/topics";
import { sharedTopics } from "~/features/topics/topics.server";
import type { ApiConnectionState, ApiRequest, MemberIntent, ReportReason } from "./connections";
import type { Member, MemberSearch, MemberTalk } from "./members";

const TIMEOUT_MILLIS = 3_000;
const SIGNED_OUT: ApiFailure = { ok: false, reason: "signedOut", field: null };

type Page<T> = { items: T[]; nextCursor: string | null };

// Return `headers` with the response, or refreshed sessions are lost.
export function openMembers(request: Request, config: SiteConfig) {
  const supabase = config.supabase && hasSession(request) ? createSupabase(request, config) : null;
  const headers = supabase?.headers ?? new Headers();
  const call = <T>(
    path: string,
    method: "GET" | "POST" | "DELETE" = "GET",
    body?: Record<string, unknown>,
  ): Promise<ApiResult<T>> =>
    supabase ? callApi<T>(supabase.client, path, { method, body }) : Promise.resolve(SIGNED_OUT);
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
      return call<Page<Member>>(`members/directory?${params}`);
    },
    find: (id: string) => call<Member>(member(id)),
    talks: (id: string) => call<{ items: MemberTalk[] }>(`${member(id)}/talks`),
    connection: (id: string) =>
      call<ApiConnectionState>(`me/connections/${encodeURIComponent(id)}`),
    connections: (cursor: string | null) =>
      call<Page<{ member: Member }>>(
        `me/connections?${new URLSearchParams({ limit: "20", ...(cursor && { cursor }) })}`,
      ),
    requests: () => call<{ received: ApiRequest[]; sentCount: number }>("me/connection-requests"),

    change(
      id: string,
      intent: MemberIntent,
      { note, reason }: { note: string | null; reason: ReportReason | null },
    ): Promise<ApiResult<unknown>> {
      const request = `me/connection-requests/${encodeURIComponent(id)}`;
      switch (intent) {
        case "mentor":
          return call(`${member(id)}/mentorship-requests`, "POST");
        case "report":
          return call(`${member(id)}/reports`, "POST", { reason });
        case "block":
          return call(`me/blocks/${encodeURIComponent(id)}`, "POST");
        case "connect":
          return call(request, "POST", { note });
        case "withdraw":
          return call(request, "DELETE");
        case "remove":
          return call(`me/connections/${encodeURIComponent(id)}`, "DELETE");
        default:
          return call(`${request}/${intent}`, "POST");
      }
    },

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
