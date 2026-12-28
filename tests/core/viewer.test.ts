// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { readConfig } from "~/core/config.server";
import { firstNameOf, initialsOf } from "~/core/viewer";
import { loadViewer } from "~/core/viewer.server";

const config = readConfig({
  SUPABASE_URL: "https://project.supabase.test",
  SUPABASE_PUBLISHABLE_KEY: "key",
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signedInRequest() {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const session = {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: "member", exp: expiresAt })}.c2ln`,
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user: { id: "member" },
  };
  return new Request("https://site.test/", {
    headers: { Cookie: `sb-project-auth-token=base64-${encode(session)}` },
  });
}

function stubSupabase(members: () => Response, user = () => Response.json({ id: "member" })) {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return url.pathname.startsWith("/auth/") ? user() : members();
  });
}

describe("names", () => {
  it.each([
    ["Zawadi Otieno", "ZO", "Zawadi"],
    ["  Zawadi  Wanjiru  Otieno ", "ZO", "Zawadi"],
    ["zawadi", "Z", "zawadi"],
    ["", "", ""],
  ])("shortens %j", (name, initials, firstName) => {
    expect(initialsOf(name)).toBe(initials);
    expect(firstNameOf(name)).toBe(firstName);
  });
});

describe("viewer", () => {
  it("uses the name from the member's profile", async () => {
    stubSupabase(() => Response.json([{ display_name: "Zawadi Otieno" }]));
    expect((await loadViewer(signedInRequest(), config)).viewer).toEqual({ name: "Zawadi Otieno" });
  });

  it("is nobody without a session, and doesn't call Supabase", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("Unexpected call")));
    const request = new Request("https://site.test/", { headers: { Cookie: "theme=dark" } });
    expect((await loadViewer(request, config)).viewer).toBeNull();
    expect((await loadViewer(signedInRequest(), readConfig({}))).viewer).toBeNull();
  });

  it.each([
    ["the session isn't valid", 401, 200],
    ["the profile can't be read", 200, 500],
  ])("is nobody when %s", async (_, userStatus, memberStatus) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubSupabase(
      () => Response.json([], { status: memberStatus }),
      () => Response.json({ id: "member" }, { status: userStatus }),
    );
    expect((await loadViewer(signedInRequest(), config)).viewer).toBeNull();
  });
});
