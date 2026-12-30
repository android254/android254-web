import { vi } from "vitest";
import { RouterContextProvider } from "react-router";
import { configContext } from "~/core/config.server";
import { newTalk, type PanelInvite, type Talk } from "~/features/speak/talk";

type Answer = { status: number; body?: unknown };

// Stands in for the backend. Anything a test doesn't set up answers 404.
export function fakeApi(answers: Record<string, Answer | (() => Answer)>) {
  const requests: { name: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const name = `${init?.method ?? "GET"} ${url.pathname.replace("/functions/v1/", "")}`;
    requests.push({
      name,
      body: typeof init?.body === "string" ? JSON.parse(init.body) : init?.body,
    });
    const found = answers[name];
    const { status, body } = (typeof found === "function" ? found() : found) ?? { status: 404 };
    if (status === 204) return new Response(null, { status });
    return new Response(JSON.stringify(body ?? {}), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
  return requests;
}

export function talk(changes: Partial<Talk> = {}): Talk {
  return {
    ...newTalk("t1"),
    status: { type: "DRAFT", lastSavedAt: "2027-01-10T09:00:00Z" },
    ...changes,
  };
}

const session = encodeURIComponent(
  JSON.stringify({ access_token: "token", refresh_token: "refresh", expires_at: 5_000_000_000 }),
);

export function routeArgs(path: string, form?: Record<string, string> | FormData, signedIn = true) {
  const context = new RouterContextProvider();
  context.set(configContext, {
    supabase: { url: "https://api.test", publishableKey: "key" },
    playStoreUrl: null,
  });
  const url = new URL(path, "https://site.test");
  const request = new Request(
    url,
    form && { method: "POST", body: form instanceof FormData ? form : new URLSearchParams(form) },
  );
  if (signedIn) request.headers.set("Cookie", `sb-api-auth-token=${session}`);
  const step = url.pathname.split("/")[2];
  return { request, url, pattern: "/speak/:step", context, params: { step } } as never;
}

// What a loader or action answered with, whether it moved on or stayed on the page.
export async function outcome(result: unknown) {
  const answer = await result;
  if (answer instanceof Response) {
    return { status: answer.status, to: answer.headers.get("Location") };
  }
  const { data, init } = answer as { data: Record<string, unknown>; init?: ResponseInit };
  return { status: init?.status ?? 200, data };
}

export const topics = [
  { id: "top_compose", name: "Jetpack Compose" },
  { id: "top_kmp", name: "Kotlin Multiplatform" },
  { id: "top_ktor", name: "Ktor & networking" },
];

export function panelist(changes: Partial<PanelInvite> = {}, name = "Wanjiru Kamau"): PanelInvite {
  const member = { id: name, displayName: name, headline: "Android engineer", avatarUrl: null };
  return { member, role: "PANELIST", status: "PENDING", ...changes };
}
