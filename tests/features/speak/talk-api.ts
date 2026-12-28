import { vi } from "vitest";
import { RouterContextProvider } from "react-router";
import { configContext } from "~/core/config.server";
import { newTalk, type Talk } from "~/features/speak/talk";

type Answer = { status: number; body?: unknown };

// Stands in for the backend. Anything a test doesn't set up answers 404.
export function fakeApi(answers: Record<string, Answer | (() => Answer)>) {
  const requests: { name: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const name = `${init?.method ?? "GET"} ${url.pathname.replace("/functions/v1/", "")}`;
    requests.push({ name, body: init?.body ? JSON.parse(init.body as string) : undefined });
    const found = answers[name];
    const { status, body } = (typeof found === "function" ? found() : found) ?? { status: 404 };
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

export function routeArgs(path: string, form?: Record<string, string>) {
  const context = new RouterContextProvider();
  context.set(configContext, {
    supabase: { url: "https://api.test", publishableKey: "key" },
    playStoreUrl: null,
  });
  const url = new URL(path, "https://site.test");
  const request = new Request(url, form && { method: "POST", body: new URLSearchParams(form) });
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
