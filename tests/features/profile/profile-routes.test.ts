// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as editProfile from "~/routes/edit-profile";
import * as editTopics from "~/routes/edit-topics";
import * as page from "~/routes/profile";
import * as photo from "~/routes/profile-photo";
import * as settings from "~/routes/settings";
import { fakeApi, outcome, routeArgs, talk } from "../speak/talk-api";
import { profile, topics } from "./profile-data";

afterEach(() => vi.unstubAllGlobals());

const answers = {
  "GET me": { status: 200, body: profile },
  "GET topics": { status: 200, body: { items: topics } },
  "PUT me": { status: 200, body: profile },
  "PUT me/topics": { status: 200, body: profile },
};

describe("Your profile", () => {
  it.each([
    ["/profile", page.loader],
    ["/profile/edit", editProfile.loader],
    ["/profile/topics", editTopics.loader],
    ["/profile/settings", settings.loader],
  ])("asks a signed-out visitor to %s to sign in, then come back", async (path, loader) => {
    fakeApi({});
    const { to } = await outcome(loader(routeArgs(path, undefined, false)));
    expect(to).toBe(`/sign-in?${new URLSearchParams({ returnTo: path })}`);
  });

  it("shows the profile even when the talks can't be loaded", async () => {
    fakeApi({ ...answers, "GET me/talk-submissions": { status: 500 } });
    const { data } = await outcome(page.loader(routeArgs("/profile")));
    expect(data).toMatchObject({ profile: { displayName: "Zawadi Ochieng" }, talks: null });
  });

  it("loads the talks beside it", async () => {
    const items = [talk({ title: "Ktor in anger" })];
    fakeApi({ ...answers, "GET me/talk-submissions": { status: 200, body: { items } } });
    expect(await outcome(page.loader(routeArgs("/profile")))).toMatchObject({
      data: { talks: [{ title: "Ktor in anger" }] },
    });
  });
});

describe("saving", () => {
  const form = { intent: "save", displayName: "Zawadi O.", linkedin: "linkedin.com/in/zawadi" };

  it("saves the profile and goes back to it", async () => {
    const requests = fakeApi(answers);
    const { to } = await outcome(editProfile.action(routeArgs("/profile/edit", form)));
    expect(to).toBe("/profile?updated=profile");
    expect(requests.at(-1)).toMatchObject({
      name: "PUT me",
      body: { displayName: "Zawadi O.", bio: "Kept as it was", links: profile.links },
    });
  });

  it("keeps what was typed when something is wrong, without saving", async () => {
    const requests = fakeApi(answers);
    const wrong = { ...form, x: "not a handle" };
    const result = await outcome(editProfile.action(routeArgs("/profile/edit", wrong)));
    expect(result).toMatchObject({
      status: 422,
      data: { answers: { x: "not a handle" }, errors: { x: expect.any(String) as string } },
    });
    expect(requests.map(({ name }) => name)).toEqual(["GET me"]);
  });

  it.each([
    [401, "signedOut"],
    [500, "failed"],
  ])("explains a %i", async (status, problem) => {
    fakeApi({ ...answers, "PUT me": { status } });
    const result = await outcome(editProfile.action(routeArgs("/profile/edit", form)));
    expect(result).toMatchObject({ data: { problem, answers: { displayName: "Zawadi O." } } });
  });

  it("saves the topics, with one that was typed but not added", async () => {
    const requests = fakeApi(answers);
    const topicForm = { intent: "save", topic: "top_kmp", newTopic: "Wear tiles" };
    const { to } = await outcome(editTopics.action(routeArgs("/profile/topics", topicForm)));
    expect(to).toBe("/profile?updated=topics");
    expect(requests.at(-1)?.body).toEqual({ topicIds: ["top_kmp"], newTopics: ["Wear tiles"] });
  });

  it("adds a topic without saving, for a page without scripts", async () => {
    const requests = fakeApi(answers);
    const topicForm = { intent: "add", topic: "top_kmp", newTopic: "Jetpack compose" };
    const result = await outcome(editTopics.action(routeArgs("/profile/topics", topicForm)));
    expect(result.data).toEqual({ picked: ["top_kmp", "top_compose"] });
    expect(requests.some(({ name }) => name.startsWith("PUT"))).toBe(false);
  });

  it("explains a name the backend refuses", async () => {
    const refused = { status: 422, body: { field: "newTopics" } };
    fakeApi({ ...answers, "PUT me/topics": refused });
    const topicForm = { intent: "save", newTopic: "evil.example" };
    const result = await outcome(editTopics.action(routeArgs("/profile/topics", topicForm)));
    expect(result.data).toMatchObject({ errors: { newTopic: expect.any(String) as string } });
  });
});

describe("the switches", () => {
  it("save on their own and stay on the page", async () => {
    const requests = fakeApi(answers);
    const result = await outcome(page.action(routeArgs("/profile", { openToWork: "on" })));
    expect(result).toMatchObject({ status: 200, data: { saved: true } });
    expect(requests.at(-1)).toMatchObject({
      name: "PUT me",
      body: { displayName: "Zawadi Ochieng", openToWork: true, showInNetwork: false },
    });
  });

  it("load the page again without scripts", async () => {
    fakeApi(answers);
    const { to } = await outcome(page.action(routeArgs("/profile", { intent: "save" })));
    expect(to).toBe("/profile?updated=profile");
  });

  it.each([
    [401, "signedOut"],
    [500, "failed"],
  ])("explain a %i", async (status, problem) => {
    fakeApi({ ...answers, "PUT me": { status } });
    expect(await outcome(page.action(routeArgs("/profile", {})))).toMatchObject({
      status: 503,
      data: { problem },
    });
  });
});

describe("the photo", () => {
  const send = (name: string, value: string | Blob) => {
    const form = new FormData();
    form.set(name, value);
    return outcome(photo.action(routeArgs("/profile/photo", form)));
  };

  it("sends the picture", async () => {
    const requests = fakeApi({ "PUT me/photo": { status: 200, body: profile } });
    const result = await send("photo", new Blob(["picture"], { type: "image/jpeg" }));
    expect(result.data).toEqual({ saved: true });
    expect(requests).toMatchObject([{ name: "PUT me/photo", body: expect.any(Blob) as Blob }]);
  });

  it("goes back to the one from GitHub", async () => {
    const requests = fakeApi({ "DELETE me/photo": { status: 200, body: profile } });
    expect((await send("intent", "github")).data).toEqual({ saved: true });
    expect(requests.map(({ name }) => name)).toEqual(["DELETE me/photo"]);
  });

  it("sends nothing when there's no picture", async () => {
    const requests = fakeApi({});
    expect(await send("photo", "text")).toMatchObject({ status: 422, data: { problem: "failed" } });
    expect(requests).toEqual([]);
  });

  it("explains when it can't be saved", async () => {
    fakeApi({ "PUT me/photo": { status: 500 } });
    expect((await send("photo", new Blob(["x"]))).data).toEqual({ problem: "failed" });
  });
});

describe("Settings", () => {
  const save = (form: Record<string, string>) =>
    outcome(settings.action(routeArgs("/profile/settings", form)));

  it("saves the notifications, with one that's missing as off", async () => {
    const requests = fakeApi({ "PUT me/notification-settings": { status: 200, body: {} } });
    const result = await save({ group: "notifications", events: "on" });
    expect(result.data).toEqual({ group: "notifications", saved: true });
    expect(requests).toEqual([
      {
        name: "PUT me/notification-settings",
        body: { meetupReminders: false, events: true, savedSessions: false },
      },
    ]);
  });

  it.each([
    [{ rsvps: "on" }, true],
    [{}, false],
  ])("saves an organiser's RSVP switch from %j as %s", async (sent, rsvps) => {
    const requests = fakeApi({ "PUT me/notification-settings": { status: 200, body: {} } });
    await save({ group: "notifications", shown: "meetupReminders events rsvps", ...sent });
    expect(requests[0]?.body).toMatchObject({ rsvps });
  });

  it("saves the chapter", async () => {
    const requests = fakeApi({ "PUT me/home-chapter": { status: 200, body: profile } });
    const result = await save({ group: "chapter", chapterId: "chp_mombasa" });
    expect(result.data).toEqual({ group: "chapter", saved: true });
    expect(requests[0]?.body).toEqual({ chapterId: "chp_mombasa" });
  });

  it("explains when it can't be saved", async () => {
    fakeApi({ "PUT me/home-chapter": { status: 500 } });
    const result = await save({ group: "chapter", chapterId: "chp_mombasa" });
    expect(result).toMatchObject({ status: 503, data: { group: "chapter", problem: "failed" } });
  });

  it.each([204, 404])("unblocks a member when the API says %i", async (status) => {
    const requests = fakeApi({ "DELETE me/blocks/m1": { status } });
    const result = await save({ group: "blocked", memberId: "m1" });
    expect(result.data).toEqual({ group: "blocked", saved: true });
    expect(requests.map(({ name }) => name)).toEqual(["DELETE me/blocks/m1"]);
  });

  it("opens without the parts that couldn't be loaded", async () => {
    fakeApi({ "GET me": { status: 200, body: profile } });
    const { data } = await outcome(settings.loader(routeArgs("/profile/settings")));
    expect(data).toMatchObject({ chapters: null, notifications: null, blocked: null });
  });
});
