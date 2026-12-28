import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loader as talksLoader } from "~/routes/my-talks";
import { action, loader } from "~/routes/talk-form";
import { loader as submittedLoader } from "~/routes/talk-submitted";
import { fakeApi, outcome, routeArgs, talk } from "./talk-api";

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

  it("starts a first talk straight away", async () => {
    fakeApi({ "GET me/talk-submissions": { status: 200, body: { items: [] } } });
    expect((await open("/speak/pitch")).to).toMatch(/^\/speak\/pitch\?talk=[\w-]{36}$/);
  });

  it("shows the talks someone already has before starting another", async () => {
    fakeApi({ "GET me/talk-submissions": { status: 200, body: { items: [talk()] } } });
    expect((await open("/speak/pitch")).to).toBe("/speak/talks");
  });

  it("opens a new talk with nothing filled in", async () => {
    const topics = [{ id: "top_kmp", name: "Kotlin Multiplatform" }];
    fakeApi({ "GET topics": { status: 200, body: { items: topics } } });
    const { data } = await open("/speak/pitch?talk=t1");
    expect(data).toMatchObject({ talk: { id: "t1", title: "", format: "FULL_SESSION" }, topics });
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

  it("doesn't edit a talk that was submitted", async () => {
    fakeApi({ [`GET ${TALK}`]: { status: 200, body: submitted } });
    expect((await open("/speak/content?talk=t1")).to).toBe("/speak/talks");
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

  it("saves an unfinished draft", async () => {
    fakeApi(saves);
    const result = await send("/speak/pitch?talk=t1", { intent: "save", title: "Half" });
    expect(result).toMatchObject({ status: 200, data: { saved: true } });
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
  ])("goes back to the step with a missing %s", async (field, path) => {
    fakeApi(refuse(field));
    expect((await submit()).to).toBe(path);
  });

  it("explains that a panel needs its panelists", async () => {
    fakeApi(refuse("panelists"));
    expect((await submit()).data).toMatchObject({ problem: "panel" });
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
