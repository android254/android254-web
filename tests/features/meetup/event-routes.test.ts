// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as event from "~/routes/event";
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
