import { act, cleanup, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckedIn, Ticket } from "~/features/ticket/ticket";
import { TicketPage } from "~/features/ticket/ticket-page";

const ticket: Ticket = {
  eventId: "evt",
  eventTitle: "January meetup",
  startsAt: "2027-01-23T06:00:00Z",
  endsAt: "2027-01-23T09:00:00Z",
  when: "Sat 23 Jan, 9:00 AM",
  day: "Today",
  attendeeName: "Zawadi Otieno",
  entry: "General admission",
  shortCode: "AB12CD",
  qr: { size: 1, path: "M0 0h1v1h-1z" },
  checkedIn: null,
};
const justNow: CheckedIn = { time: "9:41 AM", isRecent: true };

beforeEach(() => {
  // jsdom doesn't have it.
  Element.prototype.scrollIntoView = () => {};
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2027-01-23T06:41:00Z") });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Opens the ticket, then answers whether they're checked in each time it asks.
function open(changes: Partial<Ticket> = {}, answer: () => CheckedIn | null = () => null) {
  const asked = { times: 0 };
  vi.stubGlobal("fetch", async (path: string) => {
    if (path !== "/events/evt/ticket/check-in") return new Response(null, { status: 404 });
    asked.times += 1;
    return Response.json(answer());
  });
  const shown = { ...ticket, ...changes };
  const Stub = createRoutesStub([{ path: "/", Component: () => <TicketPage ticket={shown} /> }]);
  render(<Stub />);
  return asked;
}

const wait = (millis: number) => act(() => vi.advanceTimersByTimeAsync(millis));
const welcome = () => screen.queryByText("Welcome to January meetup, Zawadi!");

describe("The ticket page", () => {
  it("shows the code to scan and the one to type", async () => {
    open();
    await wait(0);
    expect(screen.getByRole("heading", { level: 1, name: "Your ticket" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Your ticket’s QR code" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Zawadi Otieno" })).toBeTruthy();
    expect(screen.getByText("Free entry · General admission · #AB12CD")).toBeTruthy();
  });

  it("welcomes someone checked in while it's open, and stops asking", async () => {
    const asked = open({}, () => justNow);
    await wait(0);
    expect(welcome()).toBeNull();
    await wait(3_500);
    expect(welcome()).toBeTruthy();
    expect(screen.getByText("Checked in · 9:41 AM")).toBeTruthy();
    expect(screen.getByRole("link", { name: "See the sessions" })).toBeTruthy();
    await wait(10_000);
    expect(asked.times).toBe(1);
  });

  it("doesn't welcome someone long after they came in", async () => {
    open({}, () => ({ ...justNow, isRecent: false }));
    await wait(3_500);
    expect(screen.getByText("Checked in · 9:41 AM")).toBeTruthy();
    expect(welcome()).toBeNull();
  });

  it("doesn't welcome someone again when it's opened again", async () => {
    const asked = open({ checkedIn: justNow });
    await wait(3_500);
    expect(screen.getByText("Checked in · 9:41 AM")).toBeTruthy();
    expect(welcome()).toBeNull();
    expect(asked.times).toBe(0);
  });

  it("still notices after the connection was down", async () => {
    let isDown = true;
    open({}, () => {
      if (isDown) throw new TypeError("Failed to fetch");
      return justNow;
    });
    await wait(7_000);
    expect(screen.getByRole("img", { name: "Your ticket’s QR code" })).toBeTruthy();
    isDown = false;
    await wait(3_500);
    expect(welcome()).toBeTruthy();
  });

  it("only asks on the day of the event", async () => {
    vi.setSystemTime(new Date("2027-01-22T12:00:00Z"));
    const asked = open();
    await wait(10_000);
    expect(asked.times).toBe(0);
  });
});
