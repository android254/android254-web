// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as agendaRoute from "~/routes/agenda";
import * as changeTimes from "~/routes/change-times";
import * as editItem from "~/routes/edit-agenda-item";
import * as findSpeakers from "~/routes/find-speakers";
import * as latest from "~/routes/latest-agenda";
import * as newBreak from "~/routes/new-break";
import * as newSession from "~/routes/new-session";
import * as start from "~/routes/start-session";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";
import { compose, event, session, tea } from "./organise-data";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2099-02-20T06:10:00Z"), toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const api = "organiser/events/evt";
const ok = (body: unknown = {}) => ({ status: 200, body });
const today = event({ status: "SCHEDULED" });
const loaded = {
  [`GET ${api}`]: ok(today),
  [`GET ${api}/sessions`]: ok({ items: [session(), tea, compose] }),
};
const args = (path: string, itemId = "ktor", form?: Record<string, string>, signedIn = true) => {
  const all: object = routeArgs(path, form, signedIn);
  return { ...all, params: { id: "evt", itemId } } as never;
};
const base = "/organise/evt/agenda";
// Loaders throw when they send someone elsewhere.
const moved = (loading: Promise<unknown>) =>
  loading.catch((thrown: unknown) => {
    if (thrown instanceof Response) return thrown;
    throw thrown;
  });

describe("the agenda's pages", () => {
  const pages = [
    [base, agendaRoute.loader],
    [`${base}/new-session`, newSession.loader],
    [`${base}/new-break`, newBreak.loader],
    [`${base}/ktor`, editItem.loader],
    [`${base}/ktor/times`, changeTimes.loader],
    [`${base}/ktor/start`, start.loader],
  ] as const;

  it.each(pages)("ask a signed-out visitor to %s to sign in", async (path, loader) => {
    fakeApi({});
    const { to } = await outcome(moved(loader(args(path, "ktor", undefined, false))));
    expect(to).toBe(`/sign-in?${new URLSearchParams({ returnTo: path })}`);
  });

  it.each(pages)("aren't found by other members: %s", async (path, loader) => {
    fakeApi({ [`GET ${api}`]: { status: 403 }, [`GET ${api}/sessions`]: { status: 403 } });
    await expect(outcome(loader(args(path)))).rejects.toMatchObject({ init: { status: 404 } });
  });

  it.each(pages.slice(1))("send someone who can't change it back: %s", async (path, loader) => {
    fakeApi({ ...loaded, [`GET ${api}`]: ok({ ...today, canRun: false }) });
    expect((await outcome(moved(loader(args(path))))).to).toBe(base);
  });

  it("asks again while it's open", async () => {
    fakeApi(loaded);
    const response = await latest.loader(args(`${base}/latest`));
    expect(await response.json()).toMatchObject({
      isRunning: true,
      items: [{ live: "planned" }, {}, {}],
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({ [`GET ${api}`]: { status: 500 } });
    expect((await latest.loader(args(`${base}/latest`))).status).toBe(503);
  });
});

describe("changing the agenda", () => {
  const send = (form: Record<string, string>) => outcome(agendaRoute.action(args(base, "", form)));

  it.each([
    ["up", { before: "tea" }],
    ["down", { after: "tea" }],
  ])("moves %s past its neighbour", async (intent, body) => {
    const requests = fakeApi({ [`POST ${api}/sessions/compose/place`]: ok() });
    const { data } = await send({ intent, sessionId: "compose", other: "tea" });
    expect(data).toEqual({ done: true });
    expect(requests).toMatchObject([{ body }]);
  });

  it.each([
    ["session", "sessions"],
    ["break", "breaks"],
  ])("removes a %s", async (kind, path) => {
    fakeApi({ [`DELETE ${api}/${path}/x`]: ok() });
    const { to } = await send({ intent: "remove", sessionId: "x", kind });
    expect(to).toBe(`${base}?done=removed`);
  });

  it("goes back to the plan", async () => {
    fakeApi({ [`DELETE ${api}/on-now`]: ok() });
    expect((await send({ intent: "plan" })).data).toEqual({ done: true });
  });

  // Any other status would keep the old list on the page.
  it("loads the list again when someone else changed it", async () => {
    fakeApi({ [`POST ${api}/sessions/tea/place`]: { status: 409 } });
    const result = await send({ intent: "up", sessionId: "tea", other: "ktor" });
    expect(result).toEqual({ status: 200, data: { problem: "changed" } });
  });
});

describe("a session's form", () => {
  const fields = {
    title: "Room databases",
    description: "",
    format: "TALK",
    start: "10:15",
    end: "10:45",
    room: "Hall A",
    draftKey: "key",
  };
  const add = (changes = {}) =>
    outcome(newSession.action(args(`${base}/new-session`, "", { ...fields, ...changes })));

  it("adds one", async () => {
    const requests = fakeApi({ ...loaded, [`POST ${api}/sessions`]: { status: 201, body: {} } });
    expect((await add()).to).toBe(`${base}?done=saved`);
    expect(requests.at(-1)?.body).toMatchObject({ startsAt: "2099-02-20T07:15:00.000Z" });
  });

  it("says what else is on then", async () => {
    fakeApi({ ...loaded, [`POST ${api}/sessions`]: { status: 422, body: { field: "overlap" } } });
    expect(await add({ start: "09:20", end: "09:40" })).toMatchObject({
      status: 422,
      data: {
        answers: { title: "Room databases" },
        errors: { start: "“Ktor in anger” is on then, 9:00 – 9:30 AM" },
      },
    });
  });

  it("saves one that's there", async () => {
    const requests = fakeApi({ ...loaded, [`PUT ${api}/sessions/ktor`]: ok() });
    const saved = await outcome(editItem.action(args(`${base}/ktor`, "ktor", fields)));
    expect(saved.to).toBe(`${base}?done=saved`);
    expect(requests.at(-1)?.name).toBe(`PUT ${api}/sessions/ktor`);
  });

  it("opens a break as a break", async () => {
    fakeApi(loaded);
    expect((await outcome(editItem.loader(args(`${base}/tea`, "tea")))).data).toMatchObject({
      kind: "break",
      answers: { title: "Tea break", minutes: "15" },
    });
  });

  it("isn't for something that's gone", async () => {
    fakeApi(loaded);
    const { to } = await outcome(editItem.loader(args(`${base}/gone`, "gone")));
    expect(to).toBe(`${base}?done=changed`);
  });
});

describe("a break's form", () => {
  it("goes after the first session that's on, once the day has started", async () => {
    fakeApi(loaded);
    const { data } = await outcome(newBreak.loader(args(`${base}/new-break`)));
    expect(data).toMatchObject({ form: { canComeFirst: false, answers: { after: "ktor" } } });
  });

  it("adds one", async () => {
    const requests = fakeApi({ [`POST ${api}/breaks`]: { status: 201, body: {} } });
    const form = { title: "Lunch", minutes: "45", after: "ktor" };
    const { to } = await outcome(newBreak.action(args(`${base}/new-break`, "", form)));
    expect(to).toBe(`${base}?done=saved`);
    expect(requests).toMatchObject([{ body: { title: "Lunch", minutes: 45, after: "ktor" } }]);
  });
});

describe("times", () => {
  const times = {
    endsAt: "2099-02-20T10:10:00Z",
    items: [
      { id: "ktor", startsAt: session().startsAt, endsAt: "2099-02-20T06:40:00Z" },
      { id: "tea", startsAt: "2099-02-20T06:40:00Z", endsAt: "2099-02-20T06:55:00Z" },
      { id: "compose", startsAt: compose.startsAt, endsAt: compose.endsAt },
    ],
  };
  const preview = {
    changes: [
      { title: "Ktor in anger", before: "9:00 – 9:30 AM", after: "9:00 – 9:40 AM" },
      { title: "Tea break", before: "9:30 – 9:45 AM", after: "9:40 – 9:55 AM" },
    ],
    meetupEnds: "1:10 PM",
  };
  const form = {
    start: "09:00",
    end: "09:40",
    moveLater: "on",
    previousStartsAt: session().startsAt,
    previousEndsAt: session().endsAt,
  };
  const change = (changes = {}) =>
    outcome(changeTimes.action(args(`${base}/ktor/times`, "ktor", { ...form, ...changes })));

  it("shows what would move, without saving it", async () => {
    const requests = fakeApi({ ...loaded, [`PUT ${api}/sessions/ktor/times`]: ok(times) });
    expect((await change({ intent: "preview" })).data).toMatchObject({ preview });
    expect(requests.at(-1)?.body).toMatchObject({ preview: true, moveLater: true });
  });

  it("saves them", async () => {
    const requests = fakeApi({ [`PUT ${api}/sessions/ktor/times`]: ok({ items: [] }) });
    expect((await change()).to).toBe(`${base}?done=times`);
    expect(requests).toMatchObject([
      { body: { endsAt: "2099-02-20T06:40:00.000Z", previousEndsAt: session().endsAt } },
    ]);
  });

  it.each([
    [409, {}, { to: `${base}?done=changed` }],
    [422, { field: "overlap" }, { status: 422, data: { errors: { end: /something else is on/ } } }],
  ])("explains a %i", async (status, body, expected) => {
    fakeApi({ [`PUT ${api}/sessions/ktor/times`]: { status, body } });
    const answer = await change();
    if ("to" in expected) return expect(answer).toMatchObject(expected);
    expect(answer.status).toBe(422);
    expect(JSON.stringify(answer.data)).toMatch(/something else is on/);
  });

  it("shows what starting early would move", async () => {
    fakeApi({ ...loaded, [`PUT ${api}/on-now`]: ok(times) });
    const { data } = await outcome(start.loader(args(`${base}/tea/start`, "tea")));
    expect(data).toMatchObject({ times: { item: { title: "Tea break" } }, preview: { preview } });
  });

  it("starts one", async () => {
    const requests = fakeApi({ [`PUT ${api}/on-now`]: ok({ items: [] }) });
    const sent = await outcome(start.action(args(`${base}/tea/start`, "tea", { moveLater: "on" })));
    expect(sent.to).toBe(`${base}?done=started`);
    expect(requests).toMatchObject([{ body: { sessionId: "tea", moveTimes: true } }]);
  });
});

describe("finding speakers", () => {
  const find = async (query: string) =>
    (await findSpeakers.loader(args(`/organise/speakers?q=${query}`))).json();

  it("looks for members by name", async () => {
    const member = { id: "njeri", displayName: "Njeri", headline: null, avatarUrl: null };
    fakeApi({ "GET members/directory": ok({ items: [member] }) });
    expect(await find("njeri")).toMatchObject({ query: "njeri", members: [{ name: "Njeri" }] });
  });

  it("says when it couldn't", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({ "GET members/directory": { status: 500 } });
    expect(await find("njeri")).toMatchObject({ members: null });
  });
});
