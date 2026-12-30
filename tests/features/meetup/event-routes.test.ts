// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as event from "~/routes/event";
import { mine } from "../ratings/ratings-data";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const row = {
  id: "evt",
  title: "KMP hour",
  description: "An hour on sharing code.",
  starts_at: "2027-01-24T15:00:00+00:00",
  ends_at: "2027-01-24T16:00:00+00:00",
  doors_open_at: "2027-01-24T14:50:00+00:00",
  capacity: null,
  status: "SCHEDULED",
  join_url: "https://meet.example/a",
  chapter: { name: "Online" },
  venue: null,
  sessions: [],
  sponsors: [],
};
const backend = (status: string, answers = {}) =>
  fakeApi({
    "GET /rest/v1/events": { status: 200, body: [row] },
    "POST /rest/v1/rpc/event_counts": {
      status: 200,
      body: [{ event_id: "evt", going_count: 2, session_count: 0 }],
    },
    "POST /rest/v1/rpc/my_rsvp": { status: 200, body: [{ status, waitlist_position: 1 }] },
    ...answers,
  });
const args = (form?: Record<string, string>, signedIn = true) => {
  const all: object = routeArgs("/events/evt", form, signedIn);
  return { ...all, params: { id: "evt" } } as never;
};

describe("An event", () => {
  it.each([
    ["GOING", "https://meet.example/a"],
    ["WAITLISTED", null],
    ["CANCELLED", null],
  ])("gives the call's link only to those going: %s", async (status, joinUrl) => {
    backend(status);
    const { data } = await outcome(event.loader(args()));
    expect(data).toMatchObject({ event: { joinUrl, goingCount: 2 } });
  });

  it.each(["GOING", "NOT_RESPONDED"])(
    "says its organisers are organising, whatever their RSVP: %s",
    async (status) => {
      backend(status, { "POST /rest/v1/rpc/manages_event": { status: 200, body: true } });
      expect((await outcome(event.loader(args()))).data).toMatchObject({
        rsvp: { status: "organising" },
        managePath: "/organise/evt",
        event: { joinUrl: "https://meet.example/a" },
      });
    },
  );

  const over = { ...row, starts_at: "2020-01-24T15:00:00Z", ends_at: "2020-01-24T16:00:00Z" };
  const past = (canRate: boolean) => ({
    "GET /rest/v1/events": { status: 200, body: [over] },
    "GET events/evt/rating": { status: 200, body: mine({ canRate }) },
  });

  it.each([
    [true, { path: "/events/evt/rate", lastDay: "Fri 29 Jan", isRated: false }],
    [false, null],
  ])("can be rated by who the backend says: %s", async (canRate, rating) => {
    backend("GOING", past(canRate));
    expect((await outcome(event.loader(args()))).data).toMatchObject({ rating });
  });

  it("doesn't ask about ratings before it's over, or for visitors", async () => {
    const upcoming = backend("GOING");
    await outcome(event.loader(args()));
    const visitor = backend("GOING", past(true));
    await outcome(event.loader(args(undefined, false)));
    const asked = [...upcoming, ...visitor].map(({ name }) => name);
    expect(asked).not.toContain("GET events/evt/rating");
  });

  it.each([
    ["GOING", 1],
    ["WAITLISTED", 0],
  ])("shows updates only to those going: %s", async (status, count) => {
    const update = { id: "upd", text: "Hall B", sentAt: "2027-01-23T06:14:00Z" };
    backend(status, { "GET events/evt/updates": { status: 200, body: { items: [update] } } });
    expect((await outcome(event.loader(args()))).data?.updates).toHaveLength(count);
  });

  it("keeps the link from visitors", async () => {
    backend("GOING");
    const { data } = await outcome(event.loader(args(undefined, false)));
    expect(data).toMatchObject({ rsvp: null, event: { joinUrl: null } });
  });

  it("is a 404 when there's no such event", async () => {
    backend("NOT_RESPONDED", { "GET /rest/v1/events": { status: 200, body: [] } });
    await expect(event.loader(args())).rejects.toMatchObject({ init: { status: 404 } });
  });
});

describe("saving a session", () => {
  const saved = {
    "GET me/saved-sessions": { status: 200, body: { items: ["ses"] } },
    "GET /rest/v1/sessions": { status: 200, body: [] },
  };

  it("shows what a member saved, until it's over", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-20T06:00:00Z"), toFake: ["Date"] });
    backend("NOT_RESPONDED", saved);
    const load = async (signedIn?: boolean) =>
      (await outcome(event.loader(args(undefined, signedIn)))).data?.saved;
    expect(await load()).toEqual({ savedIds: ["ses"], counts: {} });
    expect(await load(false)).toBeNull();
    vi.setSystemTime(new Date("2027-01-24T17:00:00Z"));
    expect(await load()).toBeNull();
    vi.useRealTimers();
  });

  it.each([
    ["save", "PUT"],
    ["unsave", "DELETE"],
  ])("sends %s", async (intent, method) => {
    const requests = fakeApi({ [`${method} me/saved-sessions/ses`]: { status: 204 } });
    const { data } = await outcome(event.action(args({ intent, sessionId: "ses" })));
    expect(data).toEqual({ done: true });
    expect(requests).toHaveLength(1);
  });

  it("says which one couldn't be saved", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({ "PUT me/saved-sessions/ses": { status: 500 } });
    const sent = await outcome(event.action(args({ intent: "save", sessionId: "ses" })));
    expect(sent).toEqual({ status: 503, data: { problem: "failed", sessionId: "ses" } });
  });
});

describe("answering", () => {
  it.each([
    ["rsvp", "POST events/evt/rsvp"],
    ["cancel", "DELETE events/evt/rsvp"],
  ])("sends %s", async (intent, name) => {
    const requests = fakeApi({ [name]: { status: 200, body: {} } });
    const { data } = await outcome(event.action(args({ intent })));
    expect(data).toEqual({ done: true });
    expect(requests.map((request) => request.name)).toEqual([name]);
  });

  it.each([
    [409, { done: true }],
    [422, { problem: "closed" }],
    [500, { problem: "failed" }],
  ])("explains a %i", async (status, expected) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({ "POST events/evt/rsvp": { status } });
    expect((await outcome(event.action(args({ intent: "rsvp" })))).data).toEqual(expected);
  });

  it("asks someone who's signed out to sign in, then come back", async () => {
    fakeApi({});
    const { to } = await outcome(event.action(args({ intent: "rsvp" }, false)));
    expect(to).toBe("/sign-in?returnTo=%2Fevents%2Fevt");
  });
});
