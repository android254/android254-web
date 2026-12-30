// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as event from "~/routes/event";
import * as ticket from "~/routes/ticket";
import * as checkIn from "~/routes/ticket-check-in";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-23T06:42:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ok = (body: unknown) => ({ status: 200, body });
const meetup = {
  id: "evt",
  title: "January meetup",
  startsAt: "2027-01-23T06:00:00Z",
  endsAt: "2027-01-23T09:00:00Z",
};
const mine = (checkedInAt: string | null = null) => ({
  attendeeName: "Zawadi Otieno",
  entryType: "SPEAKER",
  qrPayload: "A254:tkt_9981-AB12CD",
  shortCode: "AB12CD",
  checkedInAt,
});
const args = (path: string, signedIn = true) => {
  const all: object = routeArgs(path, undefined, signedIn);
  return { ...all, params: { id: "evt" } } as never;
};
const open = (signedIn = true) => outcome(ticket.loader(args("/events/evt/ticket", signedIn)));
const backend = (answer: { status: number; body?: unknown }) =>
  fakeApi({ "GET events/evt": ok(meetup), "GET events/evt/ticket": answer });

describe("The ticket", () => {
  it("has what the door needs", async () => {
    backend(ok(mine()));
    const { data } = await open();
    expect(data).toMatchObject({
      ticket: {
        eventTitle: "January meetup",
        when: "Sat 23 Jan, 9:00 AM",
        day: "Today",
        attendeeName: "Zawadi Otieno",
        entry: "Speaker",
        shortCode: "AB12CD",
        checkedIn: null,
      },
    });
  });

  it("names the day until it comes", async () => {
    vi.setSystemTime(new Date("2027-01-22T20:59:00Z"));
    backend(ok(mine()));
    expect((await open()).data).toMatchObject({ ticket: { day: "Sat 23 Jan" } });
  });

  it("asks a signed-out visitor to sign in, then come back", async () => {
    fakeApi({});
    expect((await open(false)).to).toBe("/sign-in?returnTo=%2Fevents%2Fevt%2Fticket");
  });

  it("sends someone who isn't going to the event", async () => {
    backend({ status: 404 });
    expect((await open()).to).toBe("/events/evt");
  });

  it("can be tried again when it doesn't load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    backend({ status: 500 });
    expect(await open()).toMatchObject({ status: 503, data: { ticket: null } });
  });
});

describe("The check-in", () => {
  const check = async () => {
    const response = await checkIn.loader(args("/events/evt/ticket/check-in"));
    return { status: response.status, data: (await response.json()) as unknown };
  };

  it.each([
    [null, null],
    ["2027-01-23T06:41:00Z", { time: "9:41 AM", isRecent: true }],
    ["2027-01-23T06:39:00Z", { time: "9:39 AM", isRecent: false }],
  ])("is known from the ticket: %s", async (checkedInAt, expected) => {
    backend(ok(mine(checkedInAt)));
    expect((await check()).data).toEqual(expected);
  });

  it("isn't known when the ticket can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    backend({ status: 500 });
    expect(await check()).toEqual({ status: 200, data: null });
  });
});

describe("The event's link to it", () => {
  const venue = { name: "iHub Nairobi", address: "Senteu Plaza", directions: null, map_url: null };
  const row = {
    id: "evt",
    title: "January meetup",
    description: "Talks.",
    starts_at: "2027-01-24T06:00:00+00:00",
    ends_at: "2027-01-24T09:00:00+00:00",
    doors_open_at: "2027-01-24T05:30:00+00:00",
    capacity: null,
    status: "SCHEDULED",
    join_url: null,
    chapter: { name: "Nairobi" },
    venue,
    sessions: [],
    sponsors: [],
  };

  it.each([
    ["for someone going", "GOING", {}, false, "/events/evt/ticket"],
    ["not on the waitlist", "WAITLISTED", {}, false, null],
    ["not for organisers", "GOING", {}, true, null],
    ["not online", "GOING", { venue: null, join_url: "https://meet.example/a" }, false, null],
    ["not once cancelled", "GOING", { status: "CANCELLED" }, false, null],
    ["not once it's over", "GOING", { ends_at: "2027-01-22T09:00:00Z" }, false, null],
  ])("is there %s", async (_, status, changes, manages, ticketPath) => {
    fakeApi({
      "GET /rest/v1/events": ok([{ ...row, ...changes }]),
      "POST /rest/v1/rpc/event_counts": ok([{ event_id: "evt", going_count: 2, session_count: 0 }]),
      "POST /rest/v1/rpc/my_rsvp": ok([{ status, waitlist_position: 1 }]),
      "POST /rest/v1/rpc/manages_event": ok(manages),
    });
    const { data } = await outcome(event.loader(args("/events/evt")));
    expect(data).toMatchObject({ ticketPath });
  });
});
