// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as home from "~/routes/home";
import * as meetupDay from "~/routes/meetup-day";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-23T06:20:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ok = (body: unknown) => ({ status: 200, body });
const times = { startsAt: "2027-01-23T06:00:00Z", endsAt: "2027-01-23T09:00:00Z" };
const row = {
  id: "evt",
  title: "January meetup",
  starts_at: times.startsAt,
  ends_at: times.endsAt,
  capacity: 80,
  status: "SCHEDULED",
  venue: { name: "iHub Nairobi", address: "Senteu Plaza" },
  sessions: [],
};
const wifi = { network: "Android254", password: "compose2027" };
const venue = { name: "iHub Nairobi", address: "Senteu Plaza", directions: null, mapUrl: null };
const event = {
  id: "evt",
  title: "January meetup",
  status: "SCHEDULED",
  ...times,
  doorsOpenAt: "2027-01-23T05:30:00Z",
  location: { type: "IN_PERSON", venue: { ...venue, wifi } },
  sponsors: [{ role: "HOST", sponsor: { name: "Kasha Health", websiteUrl: "http://kasha.test" } }],
};
const session = (id: string, start: string, end: string, stage: string | null) => ({
  id,
  title: `Talk ${id}`,
  startsAt: `2027-01-23T${start}:00Z`,
  endsAt: `2027-01-23T${end}:00Z`,
  stage,
  room: "Hall A",
  speakers: [{ name: "Wanjiru Kamau" }],
});
const ticket = {
  attendeeName: "Zawadi Otieno",
  entryType: "GENERAL",
  qrPayload: "A254:tkt-AB12CD",
  shortCode: "AB12CD",
  checkedInAt: null,
};

const backend = (status: string, answers = {}) =>
  fakeApi({
    "GET /rest/v1/events": ok([row]),
    "POST /rest/v1/rpc/event_counts": ok([{ event_id: "evt", going_count: 2, session_count: 2 }]),
    "POST /rest/v1/rpc/my_rsvp": ok([{ status, waitlist_position: 1 }]),
    "GET events/evt": ok(event),
    "GET events/evt/ticket": ok(ticket),
    "GET events/evt/sessions": ok({
      items: [session("1", "06:15", "06:45", null), session("2", "06:45", "07:15", null)],
    }),
    ...answers,
  });
const args = (signedIn = true): never => {
  const all: object = routeArgs("/", undefined, signedIn);
  return { ...all, params: { id: "evt" } } as never;
};
const load = async (signedIn = true) => (await outcome(home.loader(args(signedIn)))).data;

describe("The home page", () => {
  it("shows the day to someone who's going", async () => {
    backend("GOING");
    expect(await load()).toMatchObject({
      day: {
        doorsOpen: "8:30 AM",
        now: { title: "Talk 1", time: "9:15 – 9:45 AM", details: "Wanjiru Kamau · Hall A" },
        next: { title: "Talk 2" },
        venue: { wifi },
        host: { name: "Kasha Health", url: null },
        ticket: { shortCode: "AB12CD", checkedIn: null },
      },
    });
  });

  it("follows what an organiser picked", async () => {
    const items = [session("1", "06:15", "06:45", "ENDED"), session("2", "06:45", "07:15", "LIVE")];
    backend("GOING", { "GET events/evt/sessions": ok({ items }) });
    expect(await load()).toMatchObject({ day: { now: { title: "Talk 2" }, next: null } });
  });

  it.each(["WAITLISTED", "NOT_RESPONDED"])(
    "stays as usual for someone who isn't: %s",
    async (status) => {
      const requests = backend(status);
      expect(await load()).toMatchObject({ meetup: { isToday: true }, day: null });
      expect(requests.map(({ name }) => name)).not.toContain("GET events/evt");
    },
  );

  it("stays as usual for visitors, and on other days", async () => {
    backend("GOING");
    expect(await load(false)).toMatchObject({ day: null });
    vi.setSystemTime(new Date("2027-01-22T06:20:00Z"));
    expect(await load()).toMatchObject({ meetup: { isToday: false }, day: null });
  });

  it("still shows the meetup when the day can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    backend("GOING", { "GET events/evt/ticket": { status: 500 } });
    expect(await load()).toMatchObject({ meetup: { id: "evt" }, day: null });
  });

  it("has the newest update from the organisers", async () => {
    const items = ["Hall B", "Hall A"].map((text) => ({ id: text, text, sentAt: times.startsAt }));
    backend("GOING", { "GET events/evt/updates": ok({ items }) });
    expect(await load()).toMatchObject({
      day: { update: { text: "Hall B", sent: "Today, 9:00 AM" } },
    });
  });

  it("shows the day without its sessions when only they can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    backend("GOING", { "GET events/evt/sessions": { status: 500 } });
    expect(await load()).toMatchObject({ day: { now: null, next: null, venue: { wifi } } });
  });
});

describe("What an open page asks for", () => {
  const ask = async () => {
    const response = await meetupDay.loader(args());
    return { status: response.status, day: (await response.json()) as unknown };
  };

  it("is the day, then nothing once it's over or cancelled", async () => {
    backend("GOING");
    expect(await ask()).toMatchObject({ status: 200, day: { title: "January meetup" } });
    backend("GOING", { "GET events/evt": ok({ ...event, status: "CANCELLED" }) });
    expect(await ask()).toEqual({ status: 200, day: null });
    backend("GOING");
    vi.setSystemTime(new Date("2027-01-23T09:00:00Z"));
    expect(await ask()).toEqual({ status: 200, day: null });
  });

  it("is nothing for someone without a ticket", async () => {
    backend("GOING", { "GET events/evt/ticket": { status: 404 } });
    expect(await ask()).toEqual({ status: 200, day: null });
  });

  it("says when it can't be loaded, so the page keeps what it has", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    backend("GOING", { "GET events/evt": { status: 500 } });
    expect((await ask()).status).toBe(503);
  });
});
