import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SaveRequest, SaveResult } from "~/features/speak/talk-draft";
import { newTalk, type Talk } from "~/features/speak/talk";
import { outcome, panelist, talk, topics } from "./talk-api";

const pitch = { title: "Ktor in anger", format: "FULL_SESSION", topic: "top_ktor" };
const failure = (reason: "unavailable" | "signedOut" | "invalid", field: string | null = null) =>
  ({ ok: false, reason, field }) as const;

// The browser's side of the form, with the server's answers under the test's control.
async function openForm(draft: Talk = newTalk("t1"), step = "pitch") {
  vi.resetModules();
  const routes = await import("~/routes/talk-form");
  const serverLoader = vi.fn(async () => ({ talk: draft, topics, months: ["2027-01", "2027-02"] }));
  const serverAction = vi.fn(async () => ({ from: "server" }));
  const load = (name: string, query = "?talk=t1") => {
    const request = new Request(`https://site.test/speak/${name}${query}`);
    return routes.clientLoader({ request, params: { step: name }, serverLoader } as never);
  };
  const send = async (name: string, form: Record<string, string>) => {
    const url = `https://site.test/speak/${name}?talk=t1`;
    const request = new Request(url, { method: "POST", body: new URLSearchParams(form) });
    const args = { request, params: { step: name }, serverAction };
    const result: unknown = await routes.clientAction(args as never);
    const isPlain = !(result instanceof Response) && !(result as { init?: unknown }).init;
    return isPlain ? { data: result as Record<string, unknown>, to: null } : outcome(result);
  };
  await load(step);
  return { load, send, serverLoader, serverAction };
}

let saves: SaveRequest[];
let answer: () => SaveResult | Promise<SaveResult>;

beforeEach(() => {
  saves = [];
  answer = () => ({ ok: true });
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    saves.push(JSON.parse(init.body as string) as SaveRequest);
    return Response.json(await answer());
  });
});
afterEach(() => vi.unstubAllGlobals());

const finished = talk({
  title: "Ktor in anger",
  topicIds: ["top_ktor"],
  abstract: "All of it",
  outline: "Timeouts",
  level: "ADVANCED",
});

describe("the draft in the browser", () => {
  it("goes to the talks once the draft is saved", async () => {
    const { send } = await openForm();
    expect((await send("pitch", { intent: "save", ...pitch })).to).toBe("/speak/talks");
    expect(saves[0]).toMatchObject({ answers: { title: "Ktor in anger" }, submit: false });
  });

  it("sends the talk back to the pitch when the backend refuses its month", async () => {
    const { send, load } = await openForm({ ...finished, preferredMonth: "2026-12" });
    answer = () => failure("invalid", "preferredMonth");
    const { to } = await send("materials", { intent: "continue" });
    expect(to).toBe("/speak/pitch?talk=t1&check=1");
    const back = (await load("pitch", "?talk=t1&check=1")) as { errors: object };
    expect(back.errors).toEqual({
      preferredMonth: "This month isn’t open any more. Choose another.",
    });
  });

  it("leaves with what was typed, but makes no draft of an empty talk", async () => {
    const empty = await openForm();
    expect((await empty.send("pitch", { intent: "leave", title: "" })).to).toBe("/speak/talks");
    expect(saves).toEqual([]);
    const { send } = await openForm();
    expect((await send("pitch", { intent: "leave", title: "Half" })).to).toBe("/speak/talks");
    expect(saves).toMatchObject([{ answers: { title: "Half" }, submit: false }]);
  });

  it.each(["save", "go:content"])("%s needs a title", async (intent) => {
    const { send } = await openForm();
    const { data } = await send("pitch", { intent, title: " ", topic: "top_ktor" });
    expect(data).toMatchObject({ errors: { title: expect.any(String) } });
    expect(saves).toEqual([]);
  });

  it("asks for a title before leaving, or leaves without saving", async () => {
    const { send } = await openForm();
    const form = { title: "", topic: "top_ktor" };
    const { data } = await send("pitch", { intent: "leave", ...form });
    expect(data).toMatchObject({ problem: "untitled", answers: { topicIds: ["top_ktor"] } });
    expect((await send("pitch", { intent: "discard", ...form })).to).toBe("/speak/talks");
    expect(saves).toEqual([]);
  });

  it("moves to any step, finished or not, and keeps what was typed", async () => {
    const { load, send } = await openForm();
    const { to } = await send("pitch", { intent: "go:materials", title: "Half" });
    expect(to).toBe("/speak/materials?talk=t1");
    expect(await load("materials")).toMatchObject({ talk: { title: "Half" } });
    expect((await send("materials", { intent: "go:pitch" })).to).toBe("/speak/pitch?talk=t1");
  });

  it("opens the next step without waiting for the save", async () => {
    answer = () => new Promise(() => {});
    const { load, send, serverLoader } = await openForm();
    expect((await send("pitch", { intent: "continue", ...pitch })).to).toBe(
      "/speak/content?talk=t1",
    );
    expect(await load("content")).toMatchObject({ talk: { title: "Ktor in anger" } });
    expect(serverLoader).toHaveBeenCalledTimes(1);
  });

  it("finds mistakes without asking the server", async () => {
    const { send, serverAction } = await openForm();
    const { data } = await send("pitch", { intent: "continue", title: "" });
    expect(data).toMatchObject({ errors: { topicIds: "Pick at least one track" } });
    expect([saves, serverAction.mock.calls]).toEqual([[], []]);
  });

  it("sends only what changed", async () => {
    const saved = talk({ title: "Ktor in anger", topicIds: ["top_ktor"] });
    const { send } = await openForm(saved);
    await send("pitch", { intent: "continue", ...pitch });
    await send("pitch", { intent: "back", ...pitch, title: "Ktor in peace" });
    await vi.waitFor(() =>
      expect(saves).toEqual([
        { answers: { title: "Ktor in peace" }, submit: false, isSent: false },
      ]),
    );
  });

  it("sends a failed save again with the next one", async () => {
    const { send } = await openForm();
    answer = () => failure("unavailable");
    await send("pitch", { intent: "continue", ...pitch });
    const content = { abstract: "All of it", takeaway: "Timeouts", level: "ADVANCED" };
    const { data } = await send("content", { intent: "save", ...content });
    expect(data).toMatchObject({ problem: "save", answers: { abstract: "All of it" } });
    answer = () => ({ ok: true });
    await send("content", { intent: "save", ...content });
    expect(saves.at(-1)?.answers).toMatchObject({ title: "Ktor in anger", abstract: "All of it" });
  });

  it("says when someone is signed out", async () => {
    const { send } = await openForm();
    answer = () => failure("signedOut");
    const { data } = await send("pitch", { intent: "save", ...pitch });
    expect(data).toMatchObject({ problem: "signedOut" });
  });

  it("submits in one request", async () => {
    const { send } = await openForm(finished, "materials");
    expect((await send("materials", { intent: "continue" })).to).toBe("/speak/submitted?talk=t1");
    expect(saves).toEqual([{ answers: {}, submit: true, isSent: false }]);
  });

  it("goes back to the first unfinished step without trying to submit", async () => {
    const { send } = await openForm(talk({ ...finished, abstract: "" }), "materials");
    const { to } = await send("materials", { intent: "continue" });
    expect(to).toBe("/speak/content?talk=t1&check=1");
    expect(saves).toEqual([]);
  });

  it("goes back to a step the backend refused", async () => {
    const { load, send } = await openForm(finished, "materials");
    answer = () => failure("invalid", "abstract");
    const { to } = await send("materials", { intent: "continue" });
    expect(to).toBe("/speak/content?talk=t1&check=1");
    expect(await load("content", "?talk=t1&check=1")).toMatchObject({ errors: {} });
  });

  it("keeps a talk that couldn't be submitted", async () => {
    const { send } = await openForm(finished, "materials");
    answer = () => failure("unavailable");
    const { data } = await send("materials", { intent: "continue" });
    expect(data).toMatchObject({ problem: "submit" });
  });

  it("keeps an unfinished panel on its step", async () => {
    const { send } = await openForm(talk({ format: "PANEL", panelists: [panelist()] }), "panel");
    const { data } = await send("panel", { intent: "continue", ownRole: "MODERATOR" });
    expect(data).toMatchObject({ problem: "panel" });
  });

  it("adds a sent invite and a new track without loading the talk again", async () => {
    const draft = talk({ format: "PANEL" });
    const { load, send, serverLoader, serverAction } = await openForm(draft, "pitch");
    const addedTopic = { id: "top_1", name: "Ktor plugins", isCustom: true };
    serverAction.mockResolvedValueOnce({ addedTopic } as never);
    await send("pitch", { intent: "addTopic", newTopic: "Ktor plugins" });
    expect(await load("pitch")).toMatchObject({ topics: [...topics, addedTopic] });

    const invited = panelist();
    serverAction.mockResolvedValueOnce({ invited, answers: { ownRole: "MODERATOR" } } as never);
    await send("panel", { intent: "invite:mem_07", ownRole: "MODERATOR" });
    const panel = { talk: { ownRole: "MODERATOR", panelists: [invited] } };
    expect(await load("panel")).toMatchObject(panel);
    expect(serverLoader).toHaveBeenCalledTimes(1);
  });

  it("gives a new talk its own address", async () => {
    const { load } = await openForm();
    const opened = await load("pitch", "").catch((redirect: Response) => redirect);
    expect((opened as Response).headers.get("Location")).toBe("/speak/pitch?talk=t1");
  });
});

describe("editing a sent talk", () => {
  const sent = talk({ ...finished, status: { type: "SUBMITTED", at: "2027-01-11T09:00:00Z" } });

  it("sends every change together, once they're saved", async () => {
    const { send } = await openForm(sent);
    await send("pitch", { intent: "continue", ...pitch, title: "Ktor in peace" });
    expect(saves).toEqual([]);
    const content = { abstract: "More", takeaway: "Timeouts", level: "ADVANCED" };
    expect((await send("content", { intent: "save", ...content })).to).toBe("/speak/talks?talk=t1");
    expect(saves).toEqual([
      { answers: { title: "Ktor in peace", abstract: "More" }, submit: false, isSent: true },
    ]);
  });

  it("doesn't save a talk that isn't complete any more", async () => {
    const { send } = await openForm(sent);
    await send("pitch", { intent: "go:content", title: "Ktor in anger" });
    const content = { abstract: "More", takeaway: "Timeouts", level: "ADVANCED" };
    const { to } = await send("content", { intent: "save", ...content });
    expect(to).toBe("/speak/pitch?talk=t1&check=1");
    expect(saves).toEqual([]);
  });

  it("forgets the changes when it's cancelled", async () => {
    const { load, send, serverLoader } = await openForm(sent);
    await send("pitch", { intent: "continue", ...pitch, title: "Ktor in peace" });
    expect((await send("content", { intent: "cancel" })).to).toBe("/speak/talks?talk=t1");
    expect(await load("pitch")).toMatchObject({ talk: { title: "Ktor in anger" } });
    expect([saves, serverLoader.mock.calls.length]).toEqual([[], 2]);
  });

  it("says when the talk can't be changed any more", async () => {
    const { send } = await openForm(sent);
    answer = () => ({ ok: false, reason: "conflict", field: null });
    const { data } = await send("pitch", { intent: "save", ...pitch, title: "Late" });
    expect(data).toMatchObject({ problem: "closed", answers: { title: "Late" } });
  });
});
