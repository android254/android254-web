// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as editMeetup from "~/routes/edit-meetup";
import * as manage from "~/routes/manage-meetup";
import * as newMeetup from "~/routes/new-meetup";
import * as organise from "~/routes/organise";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";
import { event, filledForm, venue } from "./organise-data";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ok = (body: unknown) => ({ status: 200, body });
const choices = {
  "GET me": ok({ id: "njeri", homeChapterId: "chp_nairobi" }),
  "GET organiser/team": ok({ items: event().organisers }),
  "GET organiser/venues": ok({ items: [venue] }),
  "GET chapters": ok({ items: [{ id: "chp_nairobi", name: "Nairobi" }] }),
  "GET topics": ok({ items: event().topics }),
};
const one = { "GET organiser/events/evt": ok(event()) };
const args = (path: string, form?: Record<string, string> | FormData, signedIn = true) => {
  const all: object = routeArgs(path, form, signedIn);
  return { ...all, params: { id: "evt" } } as never;
};

describe("pages for organisers", () => {
  const pages = [
    ["/organise", organise.loader],
    ["/organise/new", newMeetup.loader],
    ["/organise/evt", manage.loader],
    ["/organise/evt/edit", editMeetup.loader],
  ] as const;

  it.each(pages)("ask a signed-out visitor to %s to sign in", async (path, loader) => {
    fakeApi({});
    const { to } = await outcome(loader(args(path, undefined, false)));
    expect(to).toBe(`/sign-in?${new URLSearchParams({ returnTo: path })}`);
  });

  it.each(pages)("aren't found by other members: %s", async (path, loader) => {
    const refused = { status: 403 };
    fakeApi({
      "GET organiser/events": refused,
      "GET organiser/events/evt": refused,
      "GET organiser/team": refused,
    });
    await expect(outcome(loader(args(path)))).rejects.toMatchObject({ init: { status: 404 } });
  });
});

describe("the list", () => {
  it("says where each meetup is up to", async () => {
    const over = { startsAt: "2020-01-01T06:00:00Z", endsAt: "2020-01-01T09:00:00Z" };
    const items = [
      event(),
      event({ status: "SCHEDULED" }),
      event({ status: "SCHEDULED", ...over }),
      event({ status: "CANCELLED" }),
    ];
    fakeApi({ "GET organiser/events": ok({ items }) });
    expect((await outcome(organise.loader(args("/organise")))).data).toMatchObject({
      calendarFeed: "https://api.test/functions/v1/calendar/meetups.ics",
      meetups: [
        { stage: "draft", date: "Fri, Feb 20, 2099", time: "09:00 AM – 01:00 PM EAT" },
        { stage: "upcoming" },
        { stage: "past" },
        { stage: "cancelled" },
      ],
    });
  });
});

describe("the form", () => {
  it("starts empty, in the organiser's own chapter", async () => {
    fakeApi(choices);
    const { data } = await outcome(newMeetup.loader(args("/organise/new")));
    expect(data).toMatchObject({
      form: {
        answers: { title: "", chapterId: "chp_nairobi" },
        team: [{ displayName: "Amani Kimani" }],
      },
    });
  });

  it("doesn't guess the chapter of an organiser who has none", async () => {
    const chapters = ["Kampala", "Nairobi"].map((name) => ({ id: name, name }));
    fakeApi({
      ...choices,
      "GET me": ok({ id: "njeri", homeChapterId: null }),
      "GET chapters": ok({ items: chapters }),
    });
    const { data } = await outcome(newMeetup.loader(args("/organise/new")));
    expect(data).toMatchObject({ form: { answers: { chapterId: "" } } });
  });

  it("starts from a copy, without its date", async () => {
    fakeApi({ ...choices, ...one });
    const { data } = await outcome(newMeetup.loader(args("/organise/new?from=evt")));
    expect(data).toMatchObject({
      form: {
        posterUrl: "https://api.test/poster.jpg",
        answers: {
          title: "Compose night",
          date: "",
          start: "09:00",
          topicIds: ["top_compose"],
          organiserIds: ["njeri", "amani"],
        },
      },
    });
  });

  it("creates a draft with its poster", async () => {
    const requests = fakeApi({
      "POST organiser/events": { status: 201, body: event() },
      "PUT organiser/events/evt/poster": ok(event()),
    });
    const poster = new File(["picture"], "poster.jpg", { type: "image/jpeg" });
    const form = filledForm({ poster, draftKey: "key" });
    const { to } = await outcome(newMeetup.action(args("/organise/new", form)));
    expect(to).toBe("/organise/evt?done=saved");
    expect(requests.map(({ name }) => name)).toEqual([
      "POST organiser/events",
      "PUT organiser/events/evt/poster",
    ]);
  });

  it.each([
    ["keeps the copied poster", {}, "evt"],
    ["leaves it out when it was removed", { removePoster: "on" }, null],
  ])("%s", async (_, changes, copiedFromEventId) => {
    const requests = fakeApi({
      "POST organiser/events": { status: 201, body: event({ coverImageUrl: null }) },
    });
    await outcome(newMeetup.action(args("/organise/new?from=evt", filledForm(changes))));
    expect(requests).toMatchObject([{ body: { copiedFromEventId } }]);
  });

  it("goes to the saved meetup even when the poster fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({
      "PUT organiser/events/evt": ok(event()),
      "DELETE organiser/events/evt/poster": { status: 500 },
    });
    const form = filledForm({ removePoster: "on" });
    const { to } = await outcome(editMeetup.action(args("/organise/evt/edit", form)));
    expect(to).toBe("/organise/evt?done=posterFailed");
  });

  it("keeps what was typed when the backend refuses a field", async () => {
    fakeApi({ "PUT organiser/events/evt": { status: 422, body: { field: "startsAt" } } });
    const result = await outcome(editMeetup.action(args("/organise/evt/edit", filledForm())));
    expect(result).toMatchObject({
      status: 422,
      data: {
        answers: { title: "Compose night" },
        errors: { date: "Pick a date and time that haven’t passed" },
      },
    });
  });

  it("isn't for a cancelled meetup", async () => {
    fakeApi({ ...choices, "GET organiser/events/evt": ok(event({ status: "CANCELLED" })) });
    const { to } = await outcome(editMeetup.loader(args("/organise/evt/edit")));
    expect(to).toBe("/organise/evt");
  });
});

describe("what an organiser does with a meetup", () => {
  it.each([
    ["publish", "POST organiser/events/evt/publish", "/organise/evt?done=published"],
    ["announce", "POST organiser/events/evt/announce", "/organise/evt?done=announced&notified=42"],
    ["cancel", "POST organiser/events/evt/cancel", "/organise/evt?done=cancelled"],
    ["remove", "DELETE organiser/events/evt", "/organise?removed"],
  ])("sends %s", async (intent, name, expected) => {
    const requests = fakeApi({ [name]: ok(intent === "announce" ? { notifiedCount: 42 } : {}) });
    const { to } = await outcome(manage.action(args("/organise/evt", { intent })));
    expect(to).toBe(expected);
    expect(requests.map((request) => request.name)).toEqual([name]);
  });

  it.each([
    [409, "refused"],
    [401, "signedOut"],
    [500, "failed"],
  ])("explains a %i", async (status, problem) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({ "DELETE organiser/events/evt": { status } });
    const { data } = await outcome(manage.action(args("/organise/evt", { intent: "remove" })));
    expect(data).toEqual({ action: "remove", problem });
  });
});
