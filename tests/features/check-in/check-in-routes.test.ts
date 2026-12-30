// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as desk from "~/routes/check-in-desk";
import * as latest from "~/routes/latest-check-ins";
import { event } from "../organise/organise-data";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const path = "/organise/evt/check-in";
const args = (form?: Record<string, string>, signedIn = true) => {
  const all: object = routeArgs(path, form, signedIn);
  return { ...all, params: { id: "evt" } } as never;
};
const zawadi = {
  type: "CHECKED_IN",
  attendeeName: "Zawadi Otieno",
  attendeeAvatarUrl: null,
  entryType: "SPEAKER",
  at: "2027-01-23T06:41:00Z",
};
const deskAnswers = {
  "GET events/evt/check-in-summary": { status: 200, body: { checkedIn: 3, capacity: 80 } },
  "GET events/evt/check-ins/recent": { status: 200, body: { items: [zawadi] } },
};
const shownDesk = {
  checkedIn: 3,
  recent: [{ name: "Zawadi Otieno", photoUrl: null, entry: "Speaker", time: "9:41 AM" }],
};
const open = (changes = {}) => {
  const body = event({ status: "SCHEDULED", ...changes });
  fakeApi({ ...deskAnswers, "GET organiser/events/evt": { status: 200, body } });
  return outcome(desk.loader(args()));
};

describe("Check-in", () => {
  it("opens with the count and the last people", async () => {
    expect((await open()).data).toMatchObject({ page: { closed: null, desk: shownDesk } });
  });

  it.each([
    ["is over", { endsAt: "2020-01-01T09:00:00Z" }, "This meetup is over."],
    ["was cancelled", { status: "CANCELLED" }, "This meetup was cancelled."],
    ["is online", { location: { type: "ONLINE" } }, "Online meetups have no door."],
  ])("is closed when the meetup %s", async (_, changes, closed) => {
    expect((await open(changes)).data).toMatchObject({ page: { closed } });
  });

  it("isn't there for a draft, or for other members", async () => {
    await expect(open({ status: "DRAFT" })).rejects.toMatchObject({ init: { status: 404 } });
    fakeApi({ "GET organiser/events/evt": { status: 403 } });
    await expect(outcome(desk.loader(args()))).rejects.toMatchObject({ init: { status: 404 } });
  });

  it("asks a signed-out visitor to sign in", async () => {
    fakeApi({});
    const { to } = await outcome(desk.loader(args(undefined, false)));
    expect(to).toBe(`/sign-in?${new URLSearchParams({ returnTo: path })}`);
  });

  it("keeps an open page up to date", async () => {
    fakeApi(deskAnswers);
    expect(await (await latest.loader(args())).json()).toMatchObject(shownDesk);
  });
});

describe("Checking someone in", () => {
  const payload = `A254:tkt_${"0a".repeat(16)}-KK7F3Q`;
  const check = async (form: Record<string, string>, status = 200, body: unknown = zawadi) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const requests = fakeApi({ ...deskAnswers, "POST events/evt/check-ins": { status, body } });
    const answer = await outcome(desk.action(args({ intent: "checkIn", key: "k1", ...form })));
    return { answer, sent: requests.filter(({ name }) => name.startsWith("POST")) };
  };

  it.each([
    ["scanned ticket", { scanned: payload }, { type: "QR_PAYLOAD", value: payload }],
    ["typed code", { typed: "kk7 f3q" }, { type: "SHORT_CODE", value: "KK7F3Q" }],
  ])("sends a %s, and answers with who and the new count", async (_, form, body) => {
    const { answer, sent } = await check(form);
    expect(sent).toMatchObject([{ body }]);
    expect(answer.data).toMatchObject({
      outcome: { type: "checkedIn", name: "Zawadi Otieno", entry: "Speaker", time: "9:41 AM" },
      desk: shownDesk,
    });
  });

  it("says who was already in, and what isn't on the list", async () => {
    const already = {
      type: "ALREADY_CHECKED_IN",
      attendeeName: "Zawadi Otieno",
      attendeeAvatarUrl: null,
      firstCheckedInAt: zawadi.at,
    };
    expect((await check({ typed: "KK7F3Q" }, 200, already)).answer.data).toMatchObject({
      outcome: { type: "alreadyIn", name: "Zawadi Otieno", time: "9:41 AM" },
    });
    const unknown = { type: "NOT_ON_LIST", scannedCode: "KK7F3Q" };
    expect((await check({ typed: "KK7F3Q" }, 200, unknown)).answer.data).toMatchObject({
      outcome: { type: "notOnList" },
    });
  });

  it("doesn't send what can't be a ticket", async () => {
    const typed = await check({ typed: "KK7" });
    expect(typed.answer).toMatchObject({ status: 422, data: { typed: "KK7" } });
    const scanned = await check({ scanned: "https://example.com" });
    expect(scanned.answer).toMatchObject({ status: 422, data: { problem: "notATicket" } });
    expect([...typed.sent, ...scanned.sent]).toEqual([]);
  });

  it.each([
    [403, "refused"],
    [409, "refused"],
    [500, "failed"],
  ])("explains a %i as %s", async (status, problem) => {
    expect((await check({ typed: "KK7F3Q" }, status)).answer.data).toMatchObject({ problem });
  });

  it("undoes the last one, and says whose it was", async () => {
    fakeApi({ ...deskAnswers, "POST events/evt/check-ins/undo": { status: 200, body: zawadi } });
    const undo = () => outcome(desk.action(args({ intent: "undo", key: "k1" })));
    expect((await undo()).data).toMatchObject({
      outcome: { type: "undone", name: "Zawadi Otieno" },
      desk: shownDesk,
    });
    fakeApi({ "POST events/evt/check-ins/undo": { status: 409 } });
    expect((await undo()).data).toEqual({ problem: "nothingToUndo" });
  });
});
