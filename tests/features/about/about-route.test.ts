// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loader } from "~/routes/about";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-20T06:00:00Z") });
  fakeApi({
    "GET /rest/v1/events": { status: 200, body: [row] },
    "POST /rest/v1/rpc/event_counts": { status: 200, body: [] },
    "POST /rest/v1/rpc/my_rsvp": { status: 200, body: [{ status: "GOING" }] },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const row = {
  id: "evt",
  title: "January meetup",
  starts_at: "2027-01-23T06:00:00Z",
  ends_at: "2027-01-23T09:00:00Z",
  capacity: 80,
  status: "SCHEDULED",
  venue: null,
  sessions: [],
};

it.each([
  ["a member's own RSVP", true, { status: "going" }],
  ["no RSVP for a visitor", false, null],
])("loads the next meetup with %s", async (_, signedIn, rsvp) => {
  const args = routeArgs("/about", undefined, signedIn) as never;
  const { data } = await outcome(loader(args));
  expect(data).toMatchObject({ meetup: { id: "evt" }, rsvp });
});
