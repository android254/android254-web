// @vitest-environment node
import { RouterContextProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { configContext, readConfig } from "~/core/config.server";
import { loader as callback } from "~/routes/auth/callback";
import { action as start } from "~/routes/auth/github";
import { action as leave } from "~/routes/auth/sign-out";

const SITE = "https://site.test";
const SUPABASE = "https://project.supabase.test";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function routeArgs(request: Request) {
  const context = new RouterContextProvider();
  context.set(
    configContext,
    readConfig({ SUPABASE_URL: SUPABASE, SUPABASE_PUBLISHABLE_KEY: "key" }),
  );
  const url = new URL(request.url);
  return { request, context, url, params: {}, pattern: url.pathname } as never;
}

function post(path: string, returnTo: string, cookies = "", origin = SITE) {
  return new Request(SITE + path, {
    method: "POST",
    headers: { Origin: origin, Cookie: cookies },
    body: new URLSearchParams({ returnTo }),
  });
}

function setCookies(response: { headers: HeadersInit }) {
  return new Headers(response.headers).getSetCookie();
}

function applyCookies(current: string, lines: string[]) {
  const jar = new Map(
    current
      .split("; ")
      .filter(Boolean)
      .map((pair) => [pair.split("=")[0], pair]),
  );
  for (const line of lines) {
    const pair = line.split("; ")[0] ?? "";
    const name = pair.split("=")[0] ?? "";
    if (/max-age=0/i.test(line)) jar.delete(name);
    else jar.set(name, pair);
  }
  return [...jar.values()].join("; ");
}

function stubSupabase(tokenStatus = 200) {
  const calls: string[] = [];
  const base64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const session = {
    access_token: `${base64({ alg: "HS256" })}.${base64({ sub: "member", exp: expiresAt })}.sig`,
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user: { id: "member", aud: "authenticated", app_metadata: {}, user_metadata: {} },
  };
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : input);
    calls.push(url.pathname + url.search);
    if (url.pathname.endsWith("/logout")) return new Response(null, { status: 204 });
    return tokenStatus === 200
      ? Response.json(session)
      : Response.json({ code: "bad_code", message: "Invalid code" }, { status: tokenStatus });
  });
  return calls;
}

async function startSignIn(returnTo: string) {
  const response = await start(routeArgs(post("/auth/github", returnTo)));
  return { response, cookies: applyCookies("", setCookies(response)) };
}

function returnFromGithub(query: string, cookies: string) {
  return callback(
    routeArgs(new Request(`${SITE}/auth/callback?${query}`, { headers: { Cookie: cookies } })),
  );
}

async function signIn(returnTo: string) {
  const started = await startSignIn(returnTo);
  const response = await returnFromGithub("code=abc", started.cookies);
  if (!(response instanceof Response)) throw new Error("Sign-in failed");
  return { response, cookies: applyCookies(started.cookies, setCookies(response)) };
}

describe("GitHub sign-in", () => {
  it("sends the visitor to GitHub sign-in and asks to return to this site", async () => {
    const { response } = await startSignIn("/speak");
    const target = new URL(response.headers.get("Location")!);
    expect(target.origin).toBe(SUPABASE);
    expect(target.searchParams.get("provider")).toBe("github");
    expect(target.searchParams.get("redirect_to")).toBe(`${SITE}/auth/callback`);
  });

  it("signs in and returns to the page they came from", async () => {
    stubSupabase();
    const { response, cookies } = await signIn("/speak?step=2");
    expect(response.headers.get("Location")).toBe("/speak?step=2");
    expect(cookies).toContain("auth-token");
    expect(cookies).not.toContain("return_to");
  });

  it("keeps every sign-in cookie away from scripts and unencrypted pages", async () => {
    stubSupabase();
    const { response } = await signIn("/speak");
    for (const line of setCookies(response)) {
      expect(line).toMatch(/httponly/i);
      expect(line).toMatch(/; secure/i);
      expect(line).toMatch(/samesite=lax/i);
    }
  });

  it("goes to the home page when asked to return to another site", async () => {
    stubSupabase();
    const { response } = await signIn("https://other.site/speak");
    expect(response.headers.get("Location")).toBe("/");
  });

  it("goes back to the page when the visitor cancels", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { cookies } = await startSignIn("/speak");
    const response = await returnFromGithub("error=access_denied", cookies);
    expect(response).toBeInstanceOf(Response);
    expect((response as Response).headers.get("Location")).toBe("/speak");
    expect(applyCookies("", setCookies(response as Response))).not.toContain("auth-token=");
  });

  it.each([
    ["Supabase refuses the code", "code=expired"],
    ["the account isn't allowed", "error=access_denied&error_code=user_banned"],
    ["GitHub or Supabase breaks", "error=server_error&error_code=unexpected_failure"],
    ["nothing came back", ""],
  ])("shows the failed page when %s", async (_, query) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubSupabase(400);
    const { cookies } = await startSignIn("/speak");
    const result = await returnFromGithub(query, cookies);
    expect(result).toMatchObject({ init: { status: 400 } });
  });

  it("refuses a code when sign-in started in another browser", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubSupabase();
    expect(await returnFromGithub("code=abc", "")).toMatchObject({ init: { status: 400 } });
  });
});

describe("sign-out", () => {
  it("removes the session from this browser only and returns to the page", async () => {
    const calls = stubSupabase();
    const { cookies } = await signIn("/speak");
    const response = await leave(routeArgs(post("/auth/sign-out", "/privacy", cookies)));
    expect(response.headers.get("Location")).toBe("/privacy");
    expect(applyCookies(cookies, setCookies(response))).not.toContain("auth-token=");
    expect(calls.at(-1)).toContain("scope=local");
  });
});

describe("forms from another site", () => {
  it.each([
    ["sign-in", start, "/auth/github"],
    ["sign-out", leave, "/auth/sign-out"],
  ])("can't start %s", async (_, action, path) => {
    const attempt = async () => action(routeArgs(post(path, "/", "", "https://other.site")));
    await expect(attempt()).rejects.toMatchObject({ status: 403 });
  });
});
