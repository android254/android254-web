import { afterEach, describe, expect, it, vi } from "vitest";
import * as editProfile from "~/routes/edit-profile";
import * as editTopics from "~/routes/edit-topics";
import * as page from "~/routes/profile";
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
