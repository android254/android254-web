// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as connectionsRoute from "~/routes/connections";
import * as profileRoute from "~/routes/member";
import * as members from "~/routes/members";
import { topics } from "../profile/profile-data";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";
import { member, viewer } from "./members-data";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});
const directory = "GET members/directory";
const signedIn = {
  "GET me": { status: 200, body: viewer },
  "GET topics": { status: 200, body: { items: topics } },
};
const page = (items: unknown[], nextCursor: string | null = null) => ({
  status: 200,
  body: { items, nextCursor },
});

const idArgs = (path: string, form?: Record<string, string>, isSignedIn = true) => {
  const args = routeArgs(path, form, isSignedIn) as { params: Record<string, string> };
  args.params = { id: "m1" };
  return args as never;
};

describe("Finding members", () => {
  it("suggests members with a shared topic, and doesn't list them twice", async () => {
    const other = member({ id: "m2", topicIds: [] });
    fakeApi({
      ...signedIn,
      [directory]: page([member(), other], "20"),
      "GET me/suggested-members": page([member(), other]),
    });
    const { data } = await outcome(members.loader(routeArgs("/members")));
    const ids = (rows: unknown) => (rows as { id: string }[]).map(({ id }) => id);
    expect([ids(data?.suggested), ids(data?.members)]).toEqual([["m1"], ["m2"]]);
    expect(data?.nextPath).toBe("/members?cursor=20");
  });

  it("leaves out suggestions during a search", async () => {
    const requests = fakeApi({ ...signedIn, [directory]: page([member()]) });
    const { data } = await outcome(members.loader(routeArgs("/members?q=kmp&show=work")));
    expect(data?.suggested).toEqual([]);
    expect(data?.members).toHaveLength(1);
    expect(requests.map(({ name }) => name)).not.toContain("GET me/suggested-members");
  });

  it("asks a visitor to sign in, then come back to the search", async () => {
    fakeApi({});
    const { to } = await outcome(members.loader(routeArgs("/members?q=kmp", undefined, false)));
    expect(to).toBe("/sign-in?returnTo=%2Fmembers%3Fq%3Dkmp");
  });

  it("starts again when the address has a cursor that isn't one", async () => {
    fakeApi({ ...signedIn, [directory]: { status: 422, body: { field: "cursor" } } });
    const { to } = await outcome(members.loader(routeArgs("/members?q=kmp&cursor=x")));
    expect(to).toBe("/members?q=kmp");
  });

  it("says when they can't be loaded", async () => {
    quiet();
    fakeApi({ ...signedIn, [directory]: { status: 500 } });
    const { status, data } = await outcome(members.loader(routeArgs("/members")));
    expect([status, data?.members]).toEqual([503, null]);
  });
});

describe("A member's profile", () => {
  const found = { ...signedIn, "GET members/m1": { status: 200, body: member() } };

  it("still opens when the talks can't be loaded", async () => {
    quiet();
    fakeApi({ ...found, "GET members/m1/talks": { status: 500 } });
    const { status, data } = await outcome(profileRoute.loader(idArgs("/members/m1")));
    expect([status, data?.talks]).toEqual([200, null]);
    expect(data?.member).toMatchObject({ name: "Amani Kimani" });
  });

  it("knows when the viewer has already asked them to mentor", async () => {
    quiet();
    fakeApi({ ...found, "GET /rest/v1/mentorship_requests": page([]) });
    const before = await outcome(profileRoute.loader(idArgs("/members/m1")));
    expect(before.data?.hasAsked).toBe(false);
    fakeApi({
      ...found,
      "GET /rest/v1/mentorship_requests": { status: 200, body: [{ mentor_id: "m1" }] },
    });
    const after = await outcome(profileRoute.loader(idArgs("/members/m1")));
    expect(after.data?.hasAsked).toBe(true);
  });

  it("is a page that doesn't exist when they can't be found, or either one blocked the other", async () => {
    quiet();
    fakeApi(signedIn);
    await expect(profileRoute.loader(idArgs("/members/m1"))).rejects.toMatchObject({
      init: { status: 404 },
    });
  });

  it("opens your own profile for yourself", async () => {
    quiet();
    fakeApi({ ...signedIn, "GET members/m1": { status: 200, body: viewer } });
    expect((await outcome(profileRoute.loader(idArgs("/members/m1")))).to).toBe("/profile");
  });

  it.each([
    ["mentor", "POST members/m1/mentorship-requests"],
    ["connect", "POST me/connection-requests/m1"],
    ["withdraw", "DELETE me/connection-requests/m1"],
    ["accept", "POST me/connection-requests/m1/accept"],
    ["ignore", "POST me/connection-requests/m1/ignore"],
    ["restore", "POST me/connection-requests/m1/restore"],
    ["remove", "DELETE me/connections/m1"],
  ])("does %s", async (intent, name) => {
    const requests = fakeApi({ [name]: { status: 201 } });
    const { data } = await outcome(profileRoute.action(idArgs("/members/m1", { intent })));
    expect(data).toEqual({ intent, done: true });
    expect(requests.map((one) => one.name)).toEqual([name]);
  });

  it.each([
    ["connect", 409, { done: true }],
    ["accept", 404, { problem: "gone" }],
    ["mentor", 422, { problem: "mentor" }],
    ["connect", 500, { problem: "failed" }],
  ])("answers %s when the API says %i", async (intent, status, expected) => {
    quiet();
    const name =
      intent === "mentor"
        ? "POST members/m1/mentorship-requests"
        : `POST me/connection-requests/m1${intent === "accept" ? "/accept" : ""}`;
    fakeApi({ [name]: { status } });
    const { data } = await outcome(profileRoute.action(idArgs("/members/m1", { intent })));
    expect(data).toEqual({ intent, ...expected });
  });

  it("sends a report with its reason, and asks for one that's missing", async () => {
    const requests = fakeApi({ "POST members/m1/reports": { status: 201 } });
    const act = (form: Record<string, string>) =>
      outcome(profileRoute.action(idArgs("/members/m1", { intent: "report", ...form })));
    expect((await act({ reason: "MADE_UP" })).data).toMatchObject({ problem: "reason" });
    expect((await act({ reason: "SPAM" })).data).toEqual({ intent: "report", done: true });
    expect(requests).toEqual([{ name: "POST members/m1/reports", body: { reason: "SPAM" } }]);
  });

  it.each([204, 409])("leaves a blocked member's page when the API says %i", async (status) => {
    fakeApi({ "POST me/blocks/m1": { status } });
    const { to } = await outcome(profileRoute.action(idArgs("/members/m1", { intent: "block" })));
    expect(to).toBe("/members?blocked=1");
  });

  it("stays on the page when blocking failed", async () => {
    quiet();
    fakeApi({ "POST me/blocks/m1": { status: 500 } });
    const { data } = await outcome(profileRoute.action(idArgs("/members/m1", { intent: "block" })));
    expect(data).toEqual({ intent: "block", problem: "failed" });
  });

  it("checks the note before sending it", async () => {
    const requests = fakeApi({ "POST me/connection-requests/m1": { status: 201 } });
    const act = (note: string) =>
      outcome(profileRoute.action(idArgs("/members/m1", { intent: "connect", note })));
    expect((await act("x".repeat(201))).data).toMatchObject({ problem: "note" });
    await act("Hi");
    expect(requests.map(({ body }) => body)).toEqual([{ note: "Hi" }]);
  });

  it("asks a visitor to sign in, then come back", async () => {
    fakeApi({});
    const { to } = await outcome(profileRoute.loader(idArgs("/members/m1", undefined, false)));
    expect(to).toBe("/sign-in?returnTo=%2Fmembers%2Fm1");
  });
});

describe("Connections", () => {
  const connections = "GET me/connections";
  it("still lists connections when the requests can't be loaded", async () => {
    quiet();
    fakeApi({
      ...signedIn,
      [connections]: page([{ member: member() }], "20"),
      "GET me/connection-requests": { status: 500 },
    });
    const { data } = await outcome(connectionsRoute.loader(routeArgs("/members/connections")));
    expect(data).toMatchObject({
      requests: null,
      connections: [{ name: "Amani Kimani" }],
      nextPath: "/members/connections?cursor=20",
    });
  });

  it("asks a visitor to sign in, then come back", async () => {
    fakeApi({});
    const args = routeArgs("/members/connections", undefined, false);
    expect((await outcome(connectionsRoute.loader(args))).to).toBe(
      "/sign-in?returnTo=%2Fmembers%2Fconnections",
    );
  });
});
