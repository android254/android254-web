import { callApi, type ApiFailure, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { createSupabase } from "~/core/supabase.server";
import { hasSession } from "~/core/viewer.server";
import type { PanelInvite, PanelMember, PanelRole, Talk, Topic } from "./talk";
import type { TalkAnswers } from "./talk-answers";

const TALK_ID = /^[\w-]{1,64}$/;
const SIGNED_OUT: ApiFailure = { ok: false, reason: "signedOut", field: null };

export function talkIdIn(request: Request): string | null {
  const id = new URL(request.url).searchParams.get("talk");
  return id && TALK_ID.test(id) ? id : null;
}

// Return `headers` with the response, or refreshed sessions are lost.
export function openTalks(request: Request, config: SiteConfig) {
  const supabase = config.supabase && hasSession(request) ? createSupabase(request, config) : null;
  const call = <T>(...args: [path: string, options?: Parameters<typeof callApi>[2]]) =>
    supabase ? callApi<T>(supabase.client, ...args) : Promise.resolve<ApiResult<T>>(SIGNED_OUT);

  return {
    headers: supabase?.headers ?? new Headers(),
    list: () => call<{ items: Talk[] }>("me/talk-submissions?limit=50"),
    load: (id: string) => call<Talk>(`me/talk-submissions/${id}`),
    // Answers that are left out keep their saved value.
    save: (id: string, answers: TalkAnswers, isSent = false) =>
      call<Talk>(`me/talk-submissions/${id}`, {
        method: "PUT",
        body: { ...answers, status: { type: isSent ? "SUBMITTED" : "DRAFT" } },
      }),
    remove: async (id: string): Promise<ApiResult<null>> => {
      const removed = await call<null>(`me/talk-submissions/${id}`, { method: "DELETE" });
      if (removed.ok || removed.reason !== "notFound") return removed;
      // Usually it's already gone, such as after a second press.
      const latest = await call<Talk>(`me/talk-submissions/${id}`);
      return !latest.ok && latest.reason === "notFound" ? { ok: true, value: null } : removed;
    },
    submit: async (id: string): Promise<ApiResult<Talk>> => {
      const submitted = await call<Talk>(`me/talk-submissions/${id}/submit`, { method: "POST" });
      if (submitted.ok || submitted.reason !== "conflict") return submitted;
      // Either it was sent twice, or the call isn't taking talks.
      const latest = await call<Talk>(`me/talk-submissions/${id}`);
      return latest.ok && latest.value.status.type !== "DRAFT" ? latest : submitted;
    },
    invite: (id: string, memberId: string, role: PanelRole) =>
      call<PanelInvite>(`me/talk-submissions/${id}/panelists`, {
        method: "POST",
        body: { memberId, role },
      }),
    findMembers: (name: string) =>
      call<{ items: PanelMember[] }>(`members?${new URLSearchParams({ q: name, limit: "10" })}`),
    // The months a talk can be for. The form still works without them.
    months: async (): Promise<string[]> => {
      const loaded = await call<{ items: string[] }>("me/talk-months");
      return loaded.ok ? loaded.value.items : [];
    },
    // Everyone's topics, then the member's own. `followed` has the IDs of the ones on their profile.
    topics: async (): Promise<ApiResult<{ items: Topic[]; followed: string[] }>> => {
      const [shared, mine] = await Promise.all([
        sharedTopics(() => call<{ items: Topic[] }>("topics")),
        call<{ items: Topic[] }>("me/topics"),
      ]);
      if (!shared.ok) return shared;
      if (!mine.ok) return mine;
      const { items } = mine.value;
      const value = {
        items: [...shared.value, ...items.filter(isCustom)],
        followed: items.map(({ id }) => id),
      };
      return { ok: true, value };
    },
    // Creates a topic on the member's profile, as the app does, and keeps the ones they have.
    createTopic: async (name: string, followed: string[]): Promise<ApiResult<Topic[]>> => {
      const saved = await call<{ customTopics?: Topic[] }>("me/topics", {
        method: "PUT",
        body: { topicIds: followed, newTopics: [name] },
      });
      return saved.ok ? { ok: true, value: saved.value.customTopics ?? [] } : saved;
    },
  };
}

export type Talks = ReturnType<typeof openTalks>;

const isCustom = (topic: Topic) => topic.isCustom === true;

const TEN_MINUTES_MILLIS = 600_000;
let topicsCache: { topics: Topic[]; until: number } | null = null;

// The same for everyone and rarely changed, so the form doesn't wait for them each time.
async function sharedTopics(
  load: () => Promise<ApiResult<{ items: Topic[] }>>,
): Promise<ApiResult<Topic[]>> {
  if (topicsCache && topicsCache.until > Date.now()) return { ok: true, value: topicsCache.topics };
  const loaded = await load();
  if (!loaded.ok) return loaded;
  topicsCache = { topics: loaded.value.items, until: Date.now() + TEN_MINUTES_MILLIS };
  return { ok: true, value: topicsCache.topics };
}
