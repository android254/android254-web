// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as meetupFeedback from "~/routes/meetup-feedback";
import * as rate from "~/routes/rate-meetup";
import * as speakerFeedback from "~/routes/speaker-feedback";
import * as talkFeedback from "~/routes/talk-feedback";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";
import { feedback, mine } from "./ratings-data";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ok = (body: unknown) => ({ status: 200, body });
const args = (path: string, form?: Record<string, string>, signedIn = true) => {
  const all: object = routeArgs(path, form, signedIn);
  return { ...all, params: { id: "evt", sessionId: "ses" } } as never;
};
const talk = {
  id: "ses",
  title: "Ktor in anger",
  format: "TALK",
  startsAt: "2027-01-24T06:45:00Z",
  speakers: [{ name: "Wanjiru Kamau" }],
};
const pages = [
  ["/events/evt/rate", rate.loader],
  ["/organise/evt/feedback", meetupFeedback.loader],
  ["/organise/evt/feedback/ses", talkFeedback.loader],
  ["/speak/feedback/ses", speakerFeedback.loader],
] as const;

it.each(pages)("%s asks a signed-out visitor to sign in", async (path, loader) => {
  fakeApi({});
  const { to } = await outcome(loader(args(path, undefined, false)));
  expect(to).toBe(`/sign-in?${new URLSearchParams({ returnTo: path })}`);
});

it.each(pages.slice(1))("%s isn't found by other members", async (path, loader) => {
  const refused = { status: 403 };
  fakeApi({
    "GET events/evt": ok(talk),
    "GET events/evt/sessions": ok({ items: [talk] }),
    "GET sessions/ses": ok(talk),
    "GET events/evt/feedback": refused,
    "GET sessions/ses/feedback": refused,
  });
  await expect(outcome(loader(args(path)))).rejects.toMatchObject({ init: { status: 404 } });
});

describe("rating a meetup", () => {
  const path = "/events/evt/rate";

  it("says the last day to rate", async () => {
    fakeApi({ "GET events/evt/rating": ok(mine()) });
    const { data } = await outcome(rate.loader(args(path)));
    expect(data).toMatchObject({ page: { lastDay: "Fri 29 Jan" } });
  });

  it("goes back to the event for someone who can't", async () => {
    fakeApi({ "GET events/evt/rating": ok(mine({ canRate: false })) });
    const { to } = await outcome(rate.loader(args(path)));
    expect(to).toBe("/events/evt?ratings=closed");
  });

  it("sends the whole form", async () => {
    const requests = fakeApi({ "PUT events/evt/rating": ok(mine()) });
    const { to } = await outcome(rate.action(args(path, { stars: "4", "stars:ses": "5" })));
    expect(to).toBe("/events/evt?ratings=sent");
    expect(requests[0]?.body).toEqual({
      stars: 4,
      comment: null,
      firstMeetup: null,
      sessions: [{ sessionId: "ses", stars: 5, comment: null }],
    });
  });

  it("doesn't thank someone who took everything back", async () => {
    fakeApi({ "PUT events/evt/rating": ok(mine()) });
    expect((await outcome(rate.action(args(path, {})))).to).toBe("/events/evt");
  });

  it("says when it closed in the meantime", async () => {
    fakeApi({ "PUT events/evt/rating": { status: 409 } });
    const { to } = await outcome(rate.action(args(path, { stars: "4" })));
    expect(to).toBe("/events/evt?ratings=closed");
  });

  it("keeps the answers when it fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({ "PUT events/evt/rating": { status: 500 } });
    const { status, data } = await outcome(rate.action(args(path, { stars: "4" })));
    expect(status).toBe(503);
    expect(data).toMatchObject({ problem: "failed", sent: { stars: 4 } });
  });
});

describe("the feedback", () => {
  it("of a meetup links to its talks, without the breaks", async () => {
    fakeApi({
      "GET events/evt": ok({ id: "evt", title: "January meetup", startsAt: talk.startsAt }),
      "GET events/evt/sessions": ok({ items: [talk, { ...talk, id: "tea", format: "BREAK" }] }),
      "GET events/evt/feedback": ok(feedback()),
    });
    const { data } = await outcome(meetupFeedback.loader(args("/organise/evt/feedback")));
    expect(data).toMatchObject({
      page: { about: "24 Jan 2027", talks: { items: [{ id: "ses", speakers: "Wanjiru Kamau" }] } },
    });
  });

  it("of a talk only has the comments a speaker may see, even for an organiser", async () => {
    const comments = [
      { id: "a", text: "Shown", status: "APPROVED" as const },
      { id: "b", text: "Waiting", status: "PENDING" as const },
      { id: "c", text: "Hidden", status: "HIDDEN" as const },
    ];
    fakeApi({
      "GET sessions/ses": ok(talk),
      "GET sessions/ses/feedback": ok(feedback({ comments })),
    });
    const { data } = await outcome(speakerFeedback.loader(args("/speak/feedback/ses")));
    expect(data).toMatchObject({
      page: { feedback: { comments: [{ id: "a", text: "Shown", status: null }] } },
    });
  });
});

describe("screening a comment", () => {
  const path = "/organise/evt/feedback/ses";
  const name = "PUT sessions/ses/feedback/comments/c1";

  it.each(["APPROVED", "HIDDEN"])("saves %s", async (status) => {
    const requests = fakeApi({ [name]: ok(feedback()) });
    const { data } = await outcome(talkFeedback.action(args(path, { commentId: "c1", status })));
    expect(data).toEqual({ commentId: "c1" });
    expect(requests).toEqual([{ name, body: { status } }]);
  });

  it("shows the latest when the comment has changed", async () => {
    fakeApi({ [name]: { status: 404 } });
    const form = { commentId: "c1", status: "APPROVED" };
    const { status, data } = await outcome(talkFeedback.action(args(path, form)));
    expect(status).toBe(200);
    expect(data).toMatchObject({ problem: "changed" });
  });
});
