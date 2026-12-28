import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { action as talksAction, loader as talksLoader } from "~/routes/my-talks";
import { action as saveTalk } from "~/routes/save-talk";
import { action, loader } from "~/routes/talk-form";
import { loader as submittedLoader } from "~/routes/talk-submitted";
import { fakeApi, outcome, panelist, routeArgs, talk, topics } from "./talk-api";

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const topicAnswers = {
  "GET topics": { status: 200, body: { items: topics } },
  "GET me/topics": { status: 200, body: { items: [topics[0]] } },
};
const TALK = "me/talk-submissions/t1";
const submitted = talk({ status: { type: "SUBMITTED", at: "2027-01-11T09:00:00Z" } });
const open = (path: string) => outcome(loader(routeArgs(path)));
const send = (path: string, form: Record<string, string>) => outcome(action(routeArgs(path, form)));

describe("opening a step", () => {
  it("sends signed-out visitors to sign in, then back to the step", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 401 } });
    expect(await open("/speak/content?talk=t1")).toEqual({
      status: 302,
      to: "/sign-in?returnTo=%2Fspeak%2Fcontent%3Ftalk%3Dt1",
    });
  });

  it("has no page for a step that doesn't exist", async () => {
    await expect(open("/speak/nope")).rejects.toMatchObject({ init: { status: 404 } });
  });

  it("asks nothing of the backend for someone without a session", async () => {
    const requests = fakeApi({});
    const result = await outcome(loader(routeArgs("/speak/pitch", undefined, false)));
    expect(result.to).toBe("/sign-in?returnTo=%2Fspeak%2Fpitch");
    expect(requests).toEqual([]);
  });

  it("comes back to the page, not to the address its data loads from", async () => {
    fakeApi({});
    const args = routeArgs("/speak/pitch?talk=t1", undefined, false) as { request: Request };
    const request = new Request("https://site.test/speak/pitch.data?talk=t1&_routes=x");
    const { to } = await outcome(loader({ ...args, request } as never));
    expect(to).toBe("/sign-in?returnTo=%2Fspeak%2Fpitch%3Ftalk%3Dt1");
  });

  it("starts a first talk straight away", async () => {
    fakeApi({ ...topicAnswers, "GET me/talk-submissions": { status: 200, body: { items: [] } } });
    const { data } = await open("/speak/pitch");
    expect(data).toMatchObject({ talk: { id: expect.stringMatching(/^[\w-]{36}$/) }, topics });
  });

  it("shows the talks someone already has before starting another", async () => {
    fakeApi({ "GET me/talk-submissions": { status: 200, body: { items: [talk()] } } });
    expect((await open("/speak/pitch")).to).toBe("/speak/talks");
  });

  it("opens a new talk with nothing filled in, and offers the member's own topics", async () => {
    const own = { id: "top_1", name: "Ktor plugins", isCustom: true };
    fakeApi({ ...topicAnswers, "GET me/topics": { status: 200, body: { items: [own] } } });
    const { data } = await open("/speak/pitch?talk=t1");
    expect(data).toMatchObject({
      talk: { id: "t1", title: "", format: "FULL_SESSION" },
      topics: [...topics, own],
    });
  });

  it("offers the open months, and still opens without them", async () => {
    const items = ["2027-01", "2027-02"];
    fakeApi({ ...topicAnswers, "GET me/talk-months": { status: 200, body: { items } } });
    expect((await open("/speak/pitch?talk=t1")).data).toMatchObject({ months: items });
    fakeApi(topicAnswers);
    expect((await open("/speak/pitch?talk=t1")).data).toMatchObject({ months: [] });
  });

  it("only asks a panel about its speakers", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 200, body: talk({ format: "PANEL" }) } });
    expect((await open("/speak/experience?talk=t1")).to).toBe("/speak/pitch?talk=t1");
    expect(await open("/speak/panel?talk=t1")).toMatchObject({ data: { talk: { id: "t1" } } });
  });

  it("reopens a draft, wherever it was started", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 200, body: talk({ abstract: "From the app" }) } });
    const { data } = await open("/speak/content?talk=t1");
    expect(data).toMatchObject({ talk: { abstract: "From the app" } });
  });

  it("goes to the first step when the talk was never saved", async () => {
    fakeApi({});
    expect((await open("/speak/materials?talk=t1")).to).toBe("/speak/pitch?talk=t1");
  });

  it("reopens a sent talk, until it's decided", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 200, body: submitted } });
    expect(await open("/speak/content?talk=t1")).toMatchObject({ data: { talk: { id: "t1" } } });
    const decided = talk({ status: { type: "DECLINED", submittedAt: "2027-01-11T09:00:00Z" } });
    fakeApi({ [`GET ${TALK}`]: { status: 200, body: decided } });
    expect((await open("/speak/content?talk=t1")).to).toBe("/speak/talks?talk=t1");
  });

  it("says so when the talk can't be loaded", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 500 } });
    expect(await open("/speak/content?talk=t1")).toEqual({
      status: 503,
      data: { talk: null, retry: "/speak/content?talk=t1" },
    });
  });

  it("marks what's missing when the backend sent the talk back", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 200, body: talk({ abstract: "A", level: "ADVANCED" }) } });
    const { data } = await open("/speak/content?talk=t1&check=1");
    expect(data?.errors).toEqual({ outline: "Add at least one takeaway" });
  });
});

describe("sending a step", () => {
  const pitch = { title: "Zero-recomposition UI", format: "LIGHTNING", topic: "top_compose" };
  const saves = { [`PUT ${TALK}`]: { status: 200, body: talk() } };

  it("saves a complete step and moves on", async () => {
    const requests = fakeApi(saves);
    const result = await send("/speak/pitch?talk=t1", { ...pitch, intent: "continue" });
    expect(result.to).toBe("/speak/content?talk=t1");
    expect(requests).toEqual([
      {
        name: `PUT ${TALK}`,
        body: {
          title: "Zero-recomposition UI",
          format: "LIGHTNING",
          topicIds: ["top_compose"],
          status: { type: "DRAFT" },
        },
      },
    ]);
  });

  it("saves nothing while something is wrong", async () => {
    const requests = fakeApi(saves);
    const result = await send("/speak/pitch?talk=t1", { intent: "continue", title: "" });
    expect(result).toMatchObject({ status: 422, data: { errors: { title: expect.any(String) } } });
    expect(requests).toEqual([]);
  });

  it("saves an unfinished draft, then shows the talks", async () => {
    fakeApi(saves);
    const result = await send("/speak/pitch?talk=t1", { intent: "save", title: "Half" });
    expect(result.to).toBe("/speak/talks");
  });

  it("leaves with what was typed, but makes no draft of an empty talk", async () => {
    const requests = fakeApi(saves);
    const leave = (title: string) => send("/speak/pitch?talk=t1", { intent: "leave", title });
    expect((await leave("")).to).toBe("/speak/talks");
    expect(requests).toEqual([]);
    expect((await leave("Half")).to).toBe("/speak/talks");
    expect(requests).toHaveLength(1);
  });

  it("saves nothing without a title", async () => {
    const requests = fakeApi(saves);
    const tryTo = (intent: string) =>
      send("/speak/pitch?talk=t1", { intent, title: "", topic: "top_kmp" });
    expect((await tryTo("save")).data).toMatchObject({ errors: { title: expect.any(String) } });
    expect((await tryTo("leave")).data).toMatchObject({ problem: "untitled" });
    expect((await tryTo("discard")).to).toBe("/speak/talks");
    expect(requests).toEqual([]);
  });

  it("opens the step that was picked from the list", async () => {
    fakeApi(saves);
    const result = await send("/speak/pitch?talk=t1", { intent: "go:materials", title: "Half" });
    expect(result.to).toBe("/speak/materials?talk=t1");
  });

  it("changes a sent talk only while every answer is right", async () => {
    const requests = fakeApi({ [`PUT ${TALK}`]: { status: 200, body: submitted } });
    const form = { ...pitch, isSent: "true", intent: "save" };
    const empty = await send("/speak/pitch?talk=t1", { ...form, title: "" });
    expect(empty).toMatchObject({ status: 422, data: { errors: { title: expect.any(String) } } });
    expect((await send("/speak/pitch?talk=t1", form)).to).toBe("/speak/talks?talk=t1");
    expect(requests.map(({ body }) => body)).toMatchObject([{ status: { type: "SUBMITTED" } }]);
  });

  it("explains when a sent talk can't be changed any more", async () => {
    fakeApi({ [`PUT ${TALK}`]: { status: 409 } });
    const form = { ...pitch, isSent: "true", intent: "save" };
    const { data } = await send("/speak/pitch?talk=t1", form);
    expect(data).toMatchObject({ problem: "closed" });
  });

  it("saves an unfinished step before going back", async () => {
    const requests = fakeApi(saves);
    const result = await send("/speak/content?talk=t1", { intent: "back", abstract: "Half" });
    expect(result.to).toBe("/speak/pitch?talk=t1");
    expect(requests[0]?.body).toMatchObject({ abstract: "Half" });
  });

  it("adds a takeaway without scripts", async () => {
    const form = { intent: "addTakeaway", takeaway: "One" };
    const { data } = await send("/speak/content?talk=t1", form);
    expect(data?.answers).toMatchObject({ outline: "One\n" });
  });

  it.each([
    [500, "save"],
    [401, "signedOut"],
  ])("keeps the answers when saving fails with %i", async (status, problem) => {
    fakeApi({ [`PUT ${TALK}`]: { status } });
    const { data } = await send("/speak/pitch?talk=t1", { ...pitch, intent: "continue" });
    expect(data).toMatchObject({ problem, answers: { title: "Zero-recomposition UI" } });
  });
});

describe("adding your own track", () => {
  const add = (form: Record<string, string>) =>
    send("/speak/pitch?talk=t1", { intent: "addTopic", ...form });
  const own = { id: "top_1", name: "Ktor plugins", isCustom: true };
  const creates = {
    ...topicAnswers,
    "PUT me/topics": { status: 200, body: { customTopics: [own] } },
  };

  it("creates it next to the topics someone has, and picks it", async () => {
    const requests = fakeApi(creates);
    const { data } = await add({ newTopic: " ktor  plugins ", topic: "top_kmp" });
    expect(data).toMatchObject({
      addedTopic: own,
      answers: { topicIds: ["top_kmp", "top_1"] },
    });
    expect(requests.at(-1)).toEqual({
      name: "PUT me/topics",
      body: { topicIds: ["top_compose"], newTopics: ["ktor  plugins"] },
    });
  });

  it("picks the listed track when the name is the same", async () => {
    const requests = fakeApi(creates);
    const { data } = await add({ newTopic: "jetpack compose" });
    expect(data).toMatchObject({ addedTopic: topics[0] });
    expect(requests.filter(({ name }) => name.startsWith("PUT"))).toEqual([]);
  });

  it("is added when someone goes on without pressing Add", async () => {
    const requests = fakeApi({ ...creates, [`PUT ${TALK}`]: { status: 200, body: talk() } });
    const form = { intent: "continue", title: "Talk", newTopic: "Ktor plugins" };
    expect((await send("/speak/pitch?talk=t1", form)).to).toBe("/speak/content?talk=t1");
    expect(requests.at(-1)?.body).toMatchObject({ topicIds: ["top_1"] });
  });

  it.each([
    ["", 200, "Type a name for your track"],
    ["www.site.test", 422, "Use 2 to 30 letters or numbers, and no links"],
    ["Ktor plugins", 500, "Couldn’t add your track. Try again."],
  ])("explains why %j wasn't added", async (newTopic, status, message) => {
    fakeApi({ ...creates, "PUT me/topics": { status } });
    expect((await add({ newTopic })).data).toMatchObject({ errors: { newTopic: message } });
  });

  it("stops at three tracks", async () => {
    fakeApi(creates);
    const args = routeArgs("/speak/pitch?talk=t1", {}) as { request: Request };
    const body = new URLSearchParams({ intent: "addTopic", newTopic: "Ktor plugins" });
    for (const { id } of topics) body.append("topic", id);
    const { headers } = args.request;
    const request = new Request(args.request.url, { method: "POST", body });
    request.headers.set("Cookie", headers.get("Cookie") ?? "");
    const { data } = await outcome(action({ ...args, request } as never));
    expect(data?.errors).toEqual({
      newTopic: "Maximum 3 tracks selected. Remove one to add your own.",
    });
  });
});

describe("the panel's speakers", () => {
  const panel = (...panelists: ReturnType<typeof panelist>[]) => ({
    [`PUT ${TALK}`]: {
      status: 200,
      body: talk({ format: "PANEL", ownRole: "MODERATOR", panelists }),
    },
  });
  const sendPanel = (form: Record<string, string>) => send("/speak/panel?talk=t1", form);

  it("finds members by name", async () => {
    const { member } = panelist();
    fakeApi({ "GET members": { status: 200, body: { items: [member] } } });
    const { data } = await sendPanel({ intent: "search", member: "wan" });
    expect(data?.search).toEqual({ query: "wan", members: [member] });
  });

  it("needs two letters to search", async () => {
    const { data } = await sendPanel({ intent: "search", member: "w" });
    expect(data?.errors).toEqual({ search: "Type at least 2 letters" });
  });

  it("saves the author's role, then invites the member", async () => {
    const requests = fakeApi({
      ...panel(),
      [`POST ${TALK}/panelists`]: { status: 201, body: panelist() },
    });
    const form = { intent: "invite:mem_07", ownRole: "MODERATOR", inviteRole: "PANELIST" };
    expect((await sendPanel(form)).data).toMatchObject({
      invited: { member: { displayName: "Wanjiru Kamau" } },
    });
    expect(requests.map(({ body }) => body)).toEqual([
      { ownRole: "MODERATOR", status: { type: "DRAFT" } },
      { memberId: "mem_07", role: "PANELIST" },
    ]);
  });

  it.each([
    [409, null, "alreadyInvited"],
    [422, "panelists", "panelFull"],
    [422, "memberId", "cannotInvite"],
    [500, null, "invite"],
  ])("explains a refused invite: %i %s", async (status, field, problem) => {
    fakeApi({ ...panel(), [`POST ${TALK}/panelists`]: { status, body: { field } } });
    expect((await sendPanel({ intent: "invite:mem_07" })).data).toMatchObject({ problem });
  });

  it("only saves the author's role when it changed", async () => {
    const requests = fakeApi({ [`POST ${TALK}/panelists`]: { status: 201, body: panelist() } });
    const form = { intent: "invite:mem_07", ownRole: "MODERATOR", savedRole: "MODERATOR" };
    expect((await sendPanel(form)).data).toMatchObject({ invited: { role: "PANELIST" } });
    expect(requests).toHaveLength(1);
  });

  it("goes on once the panel is complete", async () => {
    fakeApi(panel(panelist()));
    expect((await sendPanel({ intent: "continue" })).data).toMatchObject({ problem: "panel" });
    fakeApi(panel(panelist(), panelist()));
    expect((await sendPanel({ intent: "continue" })).to).toBe("/speak/content?talk=t1");
  });
});

describe("submitting", () => {
  const submit = () => send("/speak/materials?talk=t1", { intent: "continue" });
  const saves = { [`PUT ${TALK}`]: { status: 200, body: talk() } };
  const refuse = (field: string) => ({
    ...saves,
    [`POST ${TALK}/submit`]: { status: 422, body: { code: "VALIDATION_FAILED", field } },
  });

  it("shows the submitted page", async () => {
    fakeApi({ ...saves, [`POST ${TALK}/submit`]: { status: 200, body: submitted } });
    expect((await submit()).to).toBe("/speak/submitted?talk=t1");
  });

  it.each([
    ["title", "/speak/pitch?talk=t1&check=1"],
    ["level", "/speak/content?talk=t1&check=1"],
    ["panelists", "/speak/panel?talk=t1&check=1"],
  ])("goes back to the step with a missing %s", async (field, path) => {
    fakeApi(refuse(field));
    expect((await submit()).to).toBe(path);
  });

  it("treats a second press like the first", async () => {
    fakeApi({ [`PUT ${TALK}`]: { status: 409 } });
    expect((await submit()).to).toBe("/speak/submitted?talk=t1");
  });

  it("treats a press that lost the race like the first", async () => {
    fakeApi({
      ...saves,
      [`POST ${TALK}/submit`]: { status: 409 },
      [`GET ${TALK}`]: { status: 200, body: submitted },
    });
    expect((await submit()).to).toBe("/speak/submitted?talk=t1");
  });

  it("keeps the draft when the backend isn't taking talks", async () => {
    fakeApi({
      ...saves,
      [`POST ${TALK}/submit`]: { status: 409 },
      [`GET ${TALK}`]: { status: 200, body: talk() },
    });
    expect((await submit()).data).toMatchObject({ problem: "submit" });
  });
});

describe("deleting a talk", () => {
  const remove = () =>
    outcome(talksAction(routeArgs("/speak/talks?talk=t1", { intent: "delete" })));

  it.each([204, 404])("goes back to the talks after %i", async (status) => {
    const requests = fakeApi({ [`DELETE ${TALK}`]: { status } });
    expect((await remove()).to).toBe("/speak/talks");
    expect(requests[0]?.name).toBe(`DELETE ${TALK}`);
  });

  it("doesn't claim a talk is gone while it's still there", async () => {
    fakeApi({
      [`DELETE ${TALK}`]: { status: 404 },
      [`GET ${TALK}`]: { status: 200, body: talk() },
    });
    expect((await remove()).data).toEqual({ id: "t1", problem: "failed" });
  });

  it.each([
    [409, "accepted"],
    [401, "signedOut"],
    [500, "failed"],
  ])("explains why it couldn't after %i", async (status, problem) => {
    fakeApi({ [`DELETE ${TALK}`]: { status } });
    expect((await remove()).data).toEqual({ id: "t1", problem });
  });
});

describe("the other pages", () => {
  it("only thanks people for a talk that was submitted", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 200, body: talk() } });
    const result = await outcome(submittedLoader(routeArgs("/speak/submitted?talk=t1")));
    expect(result.to).toBe("/speak/talks");
  });

  it("asks signed-out visitors to sign in before showing their talks", async () => {
    fakeApi({ "GET me/talk-submissions": { status: 401 } });
    const result = await outcome(talksLoader(routeArgs("/speak/talks")));
    expect(result.to).toBe("/sign-in?returnTo=%2Fspeak%2Ftalks");
  });
});

describe("saving from the browser", () => {
  const save = async (body: unknown) => {
    const args = routeArgs("/speak/save?talk=t1", {}) as { request: Request };
    const request = new Request(args.request.url, {
      method: "POST",
      headers: { Cookie: args.request.headers.get("Cookie") ?? "" },
      body: JSON.stringify(body),
    });
    return (await saveTalk({ ...args, request } as never)).json() as Promise<unknown>;
  };

  it("saves the answers as a draft", async () => {
    const requests = fakeApi({ [`PUT ${TALK}`]: { status: 200, body: talk() } });
    expect(await save({ answers: { title: "New" }, submit: false })).toEqual({ ok: true });
    await save({ answers: { title: "Newer" }, submit: false, isSent: true });
    expect(requests.map(({ body }) => body)).toEqual([
      { title: "New", status: { type: "DRAFT" } },
      { title: "Newer", status: { type: "SUBMITTED" } },
    ]);
  });

  it("doesn't submit when the answers couldn't be saved", async () => {
    const requests = fakeApi({ [`PUT ${TALK}`]: { status: 500 } });
    const result = await save({ answers: { title: "New" }, submit: true });
    expect(result).toMatchObject({ ok: false, reason: "unavailable" });
    expect(requests).toHaveLength(1);
  });

  it("submits a talk that's already saved without saving it again", async () => {
    const requests = fakeApi({ [`POST ${TALK}/submit`]: { status: 200, body: talk() } });
    expect(await save({ answers: {}, submit: true })).toEqual({ ok: true });
    expect(requests.map(({ name }) => name)).not.toContain(`PUT ${TALK}`);
  });
});
