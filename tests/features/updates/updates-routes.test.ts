// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as writeUpdate from "~/routes/write-update";
import { event } from "../organise/organise-data";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const path = "/organise/evt/updates";
const api = "organiser/events/evt";
const args = (form?: Record<string, string>, signedIn = true) => {
  const all: object = routeArgs(path, form, signedIn);
  return { ...all, params: { id: "evt" } } as never;
};
const items = [{ id: "upd", text: "Hall B", sentAt: "2027-01-23T06:14:00Z" }];
const backend = (changes = {}) =>
  fakeApi({
    [`GET ${api}`]: { status: 200, body: event({ status: "SCHEDULED", ...changes }) },
    [`GET ${api}/updates`]: { status: 200, body: { items, audienceCount: 42 } },
  });

describe("updates", () => {
  it("open with what was sent and who the next one goes to", async () => {
    backend();
    expect((await outcome(writeUpdate.loader(args()))).data).toMatchObject({
      page: {
        canSend: true,
        audienceCount: 42,
        updates: [{ text: "Hall B", sent: "Sat 23 Jan, 9:14 AM" }],
      },
    });
  });

  it.each([
    ["a draft", { status: "DRAFT" }],
    ["a cancelled meetup", { status: "CANCELLED" }],
    ["one that's over", { endsAt: "2020-01-01T09:00:00Z" }],
    ["someone who isn't its own organiser", { canRun: false }],
  ])("can't be sent for %s", async (_, changes) => {
    backend(changes);
    const { data } = await outcome(writeUpdate.loader(args()));
    expect(data).toMatchObject({ page: { canSend: false } });
  });

  it("ask a signed-out visitor to sign in", async () => {
    fakeApi({});
    const { to } = await outcome(writeUpdate.loader(args(undefined, false)));
    expect(to).toBe(`/sign-in?${new URLSearchParams({ returnTo: path })}`);
  });

  it("aren't found by other members", async () => {
    fakeApi({ [`GET ${api}`]: { status: 403 }, [`GET ${api}/updates`]: { status: 403 } });
    await expect(outcome(writeUpdate.loader(args()))).rejects.toMatchObject({
      init: { status: 404 },
    });
  });

  const send = (text: string) => outcome(writeUpdate.action(args({ text, draftKey: "key" })));

  it("are sent, and say how many were told", async () => {
    const requests = fakeApi({
      [`POST ${api}/updates`]: { status: 201, body: { notifiedCount: 42 } },
    });
    expect((await send(" We’re in Hall B\r\nnow ")).to).toBe(`${path}?notified=42`);
    expect(requests).toMatchObject([{ body: { text: "We’re in Hall B\nnow" } }]);
  });

  it.each(["  ", "a".repeat(501)])("are checked before sending", async (text) => {
    const requests = fakeApi({});
    expect((await send(text)).status).toBe(422);
    expect(requests).toEqual([]);
  });

  // The same key makes trying again safe.
  it.each([
    [500, "failed"],
    [409, "refused"],
  ])("keep the text and its key after a %i", async (status, problem) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeApi({ [`POST ${api}/updates`]: { status } });
    expect((await send("Hall B")).data).toEqual({ text: "Hall B", draftKey: "key", problem });
  });
});
