import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import type { NotificationRow } from "~/features/notifications/notifications";
import { NotificationsPage } from "~/features/notifications/notifications-page";

afterEach(cleanup);

const row = (changes: Partial<NotificationRow> = {}): NotificationRow => ({
  id: "n1",
  title: "Meetup in 3 days",
  body: "January Meetup",
  isRead: false,
  category: "Events",
  icon: "event",
  createdAt: "2027-01-10T07:00:00Z",
  age: "2 hours ago",
  to: "/events/evt",
  isOnlyInApp: false,
  ...changes,
});

function open(
  rows: NotificationRow[],
  props: Partial<ComponentProps<typeof NotificationsPage>> = {},
) {
  const sent: Record<string, unknown>[] = [];
  const page = (
    <NotificationsPage
      groups={rows.length > 0 ? [{ title: "Today", rows }] : []}
      unreadCount={0}
      path="/notifications"
      isFirstPage
      olderPath={null}
      failed={false}
      {...props}
    />
  );
  const Stub = createRoutesStub([
    { path: "/", Component: () => page },
    {
      path: "/notifications",
      // Never answers, so the page stays busy.
      action: async ({ request }) => {
        sent.push(Object.fromEntries(await request.formData()));
        return new Promise(() => {});
      },
    },
  ]);
  render(<Stub />);
  return sent;
}

describe("Notifications page", () => {
  it("marks one as read on the way to what it's about, and only once", async () => {
    const sent = open([row()]);
    const button = screen.getByRole("button", { name: "Meetup in 3 days" });
    fireEvent.click(button);
    await screen.findByText("Opening…");
    fireEvent.click(button);
    await waitFor(() => expect(sent).toEqual([{ id: "n1", to: "/events/evt" }]));
  });

  it("only links to it when it's read already", () => {
    open([row({ isRead: true })]);
    const link = screen.getByRole("link", { name: "Meetup in 3 days" });
    expect(link.getAttribute("href")).toBe("/events/evt");
    expect(screen.queryByText("New:")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says when something is only in the app, and can still mark it as read", async () => {
    const sent = open([row({ to: null, isOnlyInApp: true })], { path: "/notifications?cursor=c" });
    expect(screen.getByText("Open the Android254 app to see it.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mark as read" }));
    await waitFor(() => expect(sent).toEqual([{ id: "n1", to: "/notifications?cursor=c" }]));
  });

  it("marks all as read, also when the unread ones are on another page", async () => {
    const sent = open([row({ isRead: true })], { unreadCount: 2 });
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() => expect(sent).toEqual([{ intent: "all", to: "/notifications" }]));
  });

  it("links to older and newest ones", () => {
    open([row()], { isFirstPage: false, olderPath: "/notifications?cursor=d" });
    expect(screen.getByRole("link", { name: "Older" }).getAttribute("href")).toBe(
      "/notifications?cursor=d",
    );
    expect(screen.getByRole("link", { name: "Newest" }).getAttribute("href")).toBe(
      "/notifications",
    );
  });

  it("says when there's nothing, or when marking failed", () => {
    open([]);
    expect(screen.getByText("You’re all caught up")).toBeTruthy();
    cleanup();
    open([row()], { failed: true });
    expect(screen.getByRole("alert").textContent).toContain("Couldn’t mark as read");
  });
});
