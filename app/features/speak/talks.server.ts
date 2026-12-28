import { callApi, type ApiFailure, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { createSupabase } from "~/core/supabase.server";
import type { Talk, Topic } from "./talk";
import type { TalkAnswers } from "./talk-answers";

const TALK_ID = /^[\w-]{1,64}$/;
const SIGNED_OUT: ApiFailure = { ok: false, reason: "signedOut", field: null };

export function talkIdIn(request: Request): string | null {
  const id = new URL(request.url).searchParams.get("talk");
  return id && TALK_ID.test(id) ? id : null;
}

// Return `headers` with the response, or refreshed sessions are lost.
export function openTalks(request: Request, config: SiteConfig) {
  const supabase = config.supabase && createSupabase(request, config);
  const call = <T>(...args: [path: string, options?: Parameters<typeof callApi>[2]]) =>
    supabase ? callApi<T>(supabase.client, ...args) : Promise.resolve<ApiResult<T>>(SIGNED_OUT);

  return {
    headers: supabase?.headers ?? new Headers(),
    list: () => call<{ items: Talk[] }>("me/talk-submissions?limit=50"),
    load: (id: string) => call<Talk>(`me/talk-submissions/${id}`),
    // Answers that are left out keep their saved value.
    save: (id: string, answers: TalkAnswers) =>
      call<Talk>(`me/talk-submissions/${id}`, {
        method: "PUT",
        body: { ...answers, status: { type: "DRAFT" } },
      }),
    submit: (id: string) => call<Talk>(`me/talk-submissions/${id}/submit`, { method: "POST" }),
    topics: () => call<{ items: Topic[] }>("topics"),
  };
}

export type Talks = ReturnType<typeof openTalks>;
