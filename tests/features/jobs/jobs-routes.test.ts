// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as jobRoute from "~/routes/job";
import * as jobsRoute from "~/routes/jobs";
import { fakeApi, outcome, routeArgs, topics } from "../speak/talk-api";
import { job } from "./jobs-data";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});
const page = (items: unknown[], nextCursor: string | null = null) => ({
  status: 200,
  body: { items, nextCursor, totalCount: items.length },
});
const shared = { "GET topics": { status: 200, body: { items: topics } } };
const member = {
  ...shared,
  "GET me": { status: 200, body: { topicIds: ["top_kmp", "top_own"] } },
  "GET me/saved-jobs": { status: 200, body: { items: ["j2"] } },
  "GET me/connection-requests": { status: 200, body: { received: [{}], sentCount: 0 } },
};
const load = (path: string, signedIn = true) =>
  outcome(jobsRoute.loader(routeArgs(path, undefined, signedIn)));

// The address of each request, because the fake API leaves out the search.
function watchSearches() {
  const searches: string[] = [];
  const answer = globalThis.fetch;
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname.endsWith("/jobs")) searches.push(url.search);
    return answer(input, init);
  });
  return searches;
}

const jobArgs = (form?: Record<string, string>, signedIn = true) => {
  const args = routeArgs("/jobs/j1", form, signedIn) as { params: Record<string, string> };
  args.params = { id: "j1" };
  return args as never;
};

describe("Finding jobs", () => {
  it("shows them to visitors", async () => {
    fakeApi({ ...shared, "GET jobs": page([job()], "20") });
    const { data } = await load("/jobs?q=android", false);
    expect(data).toMatchObject({
      jobs: [{ id: "j1", isSaved: false }],
      nextPath: "/jobs?q=android&cursor=20",
      member: null,
    });
  });

  it("asks the API for what was picked", async () => {
    fakeApi({ ...member, "GET jobs": page([]) });
    const searches = watchSearches();
    await load("/jobs?where=on-site&type=internship&topic=mine");
    expect(searches).toEqual(["?limit=20&workMode=ONSITE&employmentType=INTERNSHIP&topic=top_kmp"]);
  });

  it("only shows saved jobs, from every page of the search", async () => {
    let calls = 0;
    fakeApi({
      ...member,
      "GET jobs": () => (++calls === 1 ? page([job()], "100") : page([job({ id: "j2" })])),
    });
    const { data } = await load("/jobs?saved=1");
    expect(data).toMatchObject({ jobs: [{ id: "j2", isSaved: true }], totalCount: 1 });
  });

  it("asks a visitor who wants saved jobs to sign in", async () => {
    fakeApi(shared);
    expect((await load("/jobs?saved=1", false)).to).toBe("/sign-in?returnTo=%2Fjobs%3Fsaved%3D1");
  });

  it("starts again without a topic that doesn't exist", async () => {
    fakeApi({ ...shared, "GET jobs": { status: 422, body: { field: "topic" } } });
    expect((await load("/jobs?q=kmp&topic=x", false)).to).toBe("/jobs?q=kmp");
  });

  it("says when they can't be loaded", async () => {
    quiet();
    fakeApi({ ...shared, "GET jobs": { status: 500 } });
    expect(await load("/jobs", false)).toMatchObject({ status: 503, data: { jobs: null } });
  });
});

describe("A job", () => {
  it("opens for visitors", async () => {
    fakeApi({ ...shared, "GET jobs/j1": { status: 200, body: job() } });
    const { data } = await outcome(jobRoute.loader(jobArgs(undefined, false)));
    expect(data?.job).toMatchObject({ title: "Android engineer", topics: ["Jetpack Compose"] });
  });

  it("is a page that doesn't exist when it can't be found", async () => {
    fakeApi(shared);
    await expect(jobRoute.loader(jobArgs(undefined, false))).rejects.toMatchObject({
      init: { status: 404 },
    });
  });

  it.each([
    ["save", "PUT me/saved-jobs/j1"],
    ["unsave", "DELETE me/saved-jobs/j1"],
  ])("does %s", async (intent, name) => {
    const requests = fakeApi({ [name]: { status: 204 } });
    expect((await outcome(jobRoute.action(jobArgs({ intent })))).data).toEqual({ done: true });
    expect(requests.map((one) => one.name)).toEqual([name]);
  });

  it("asks a visitor to sign in before saving, then come back to the job", async () => {
    fakeApi({});
    const { to } = await outcome(jobRoute.action(jobArgs({ intent: "save" }, false)));
    expect(to).toBe("/sign-in?returnTo=%2Fjobs%2Fj1");
  });

  it("says when it couldn't be saved", async () => {
    quiet();
    fakeApi({ "PUT me/saved-jobs/j1": { status: 500 } });
    const saved = await outcome(jobRoute.action(jobArgs({ intent: "save" })));
    expect(saved).toEqual({ status: 503, data: { problem: "failed" } });
  });
});
