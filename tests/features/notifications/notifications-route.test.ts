// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as notifications from "~/routes/notifications";
import { fakeApi, outcome, routeArgs } from "../speak/talk-api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const list = "GET me/notifications";
const read = "POST me/notifications/n1/read";
const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});

describe("Notifications", () => {
  it("lists a page, with a link to the older ones", async () => {
    fakeApi({ [list]: { status: 200, body: { items: [], nextCursor: "abc" } } });
    const { data } = await outcome(notifications.loader(routeArgs("/notifications?cursor=x")));
    expect(data).toEqual({
      groups: [],
      path: "/notifications?cursor=x",
      isFirstPage: false,
      olderPath: "/notifications?cursor=abc",
    });
  });

  it("asks a visitor to sign in, then come back", async () => {
    fakeApi({});
    const args = routeArgs("/notifications", undefined, false);
    expect((await outcome(notifications.loader(args))).to).toBe(
      "/sign-in?returnTo=%2Fnotifications",
    );
  });

  it("starts again when the address has a cursor that isn't one", async () => {
    fakeApi({ [list]: { status: 422, body: { field: "cursor" } } });
    const { to } = await outcome(notifications.loader(routeArgs("/notifications?cursor=x")));
    expect(to).toBe("/notifications");
  });

  it("says when they can't be loaded", async () => {
    quiet();
    fakeApi({ [list]: { status: 500 } });
    const { status, data } = await outcome(notifications.loader(routeArgs("/notifications")));
    expect([status, data?.groups]).toEqual([503, null]);
  });

  it.each([
    [{ id: "n1", to: "/events/evt" }, read, "/events/evt"],
    [{ intent: "all", to: "/notifications" }, "POST me/notifications/read-all", "/notifications"],
    [{ id: "n1", to: "https://evil.example" }, read, "/"],
  ])("marks %j as read, then goes on", async (form, name, to) => {
    const requests = fakeApi({ [name]: { status: 204 } });
    const args = routeArgs("/notifications", form);
    expect((await outcome(notifications.action(args))).to).toBe(to);
    expect(requests.map((request) => request.name)).toEqual([name]);
  });

  it("still opens one it couldn't mark, but says so on the list", async () => {
    quiet();
    fakeApi({ [read]: { status: 500 } });
    const act = (to: string) =>
      outcome(notifications.action(routeArgs("/notifications", { id: "n1", to })));
    expect((await act("/events/evt")).to).toBe("/events/evt");
    expect((await act("/notifications")).data).toEqual({ problem: "failed" });
  });
});
