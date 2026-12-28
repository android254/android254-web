import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { EventPage } from "~/features/meetup/event-page";
import { EventsPage } from "~/features/meetup/events-page";
import type { Rsvp } from "~/features/meetup/meetup";
import { RsvpButton, type RsvpResult } from "~/features/meetup/rsvp-button";
import { details, summary } from "./meetup-data";

afterEach(cleanup);

function open(page: ReactNode, answer: RsvpResult = { done: true }) {
  const sent: unknown[] = [];
  const Stub = createRoutesStub([
    { path: "/", Component: () => page },
    {
      path: "/events/:id",
      action: async ({ request, params }) => {
        sent.push([params.id, (await request.formData()).get("intent")]);
        return answer;
      },
    },
  ]);
  render(<Stub />);
  return sent;
}

const button = (changes = {}, rsvp: Rsvp | null = { status: "none" }, signedIn = true) => (
  <RsvpButton meetup={{ ...summary, ...changes }} rsvp={rsvp} signedIn={signedIn} canCancel />
);

describe("RSVP", () => {
  it("asks visitors to sign in, then brings them back to the event", () => {
    open(button({}, null, false));
    expect(screen.getByRole("link", { name: "RSVP" }).getAttribute("href")).toBe(
      "/sign-in?returnTo=%2Fevents%2Fevt",
    );
  });

  it("sends a member's RSVP", async () => {
    const sent = open(button());
    fireEvent.click(screen.getByRole("button", { name: "RSVP" }));
    await waitFor(() => expect(sent).toEqual([["evt", "rsvp"]]));
  });

  it("offers the waitlist when it's full", () => {
    open(button({ seatsLeft: 0 }));
    expect(screen.getByRole("button", { name: "Join the waitlist" })).toBeTruthy();
  });

  it("shows the member's answer instead of the button", () => {
    open(button({}, { status: "going" }));
    expect(screen.getByText("You’re going")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "RSVP" })).toBeNull();
    cleanup();
    open(button({}, { status: "waitlisted", position: 3 }));
    expect(screen.getByText("You’re number 3 on the waitlist")).toBeTruthy();
  });

  it("takes no RSVPs once it's cancelled or over", () => {
    open(button({ isCancelled: true }));
    expect(screen.getByText("Cancelled")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    open(button({ isOver: true }));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("explains when it couldn't be saved, and keeps the button", async () => {
    open(button(), { problem: "failed" });
    fireEvent.click(screen.getByRole("button", { name: "RSVP" }));
    expect(await screen.findByText("Couldn’t change your RSVP")).toBeTruthy();
    expect(screen.getByRole("button", { name: "RSVP" })).toBeTruthy();
  });
});

describe("Events", () => {
  it("lists what's coming and what's past, and marks the ones the member is going to", () => {
    const past = { ...summary, id: "old", title: "December meetup", isOver: true };
    const online = { ...summary, id: "online", title: "KMP hour", venue: null, goingCount: 0 };
    open(<EventsPage meetups={{ upcoming: [summary, online], past: [past] }} goingTo={["evt"]} />);
    const row = (title: string) => screen.getByText(title).closest("li")?.textContent;
    expect(row("January meetup")).toContain("42 going · 4 sessions");
    expect(row("January meetup")).toContain("You’re going");
    expect(row("KMP hour")).toContain("Online");
    expect(row("KMP hour")).not.toContain("You’re going");
    expect(row("December meetup")).not.toContain("going");
    expect(screen.getByText("January meetup").getAttribute("href")).toBe("/events/evt");
  });

  it("says when there's nothing planned, and when it couldn't be loaded", () => {
    open(<EventsPage meetups={{ upcoming: [], past: [] }} goingTo={[]} />);
    expect(screen.getByText(/next date isn’t set/)).toBeTruthy();
    expect(screen.queryByText("Past")).toBeNull();
    cleanup();
    open(<EventsPage meetups={null} goingTo={[]} />);
    expect(screen.getByText("Couldn’t load the events")).toBeTruthy();
  });
});

describe("An event", () => {
  const page = (changes = {}) => (
    <EventPage event={{ ...details, ...changes }} rsvp={null} signedIn={false} />
  );

  it("says when and where it is, who's going, and what's on", () => {
    open(page());
    for (const text of [
      "Sun, Jan 24, 2027",
      "09:30 AM – 01:00 PM EAT. Doors open at 09:00 AM.",
      "iHub Nairobi, Senteu Plaza",
      "42 going",
      "Free · 38 seats left",
      "Ktor in anger",
      "Panel · Hall A",
      "What broke, and why.",
      "Kasha Health",
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByRole("list", { name: "Speakers" }).textContent).toBe(
      "Wanjiru Kamau · Android lead, Safaricom",
    );
  });

  it("only gives the call's link when there is one", () => {
    open(page({ venue: null }));
    expect(screen.getByText("RSVP to get the link.")).toBeTruthy();
    cleanup();
    open(page({ venue: null, joinUrl: "https://meet.example/a" }));
    expect(screen.getByText("Join the call").getAttribute("href")).toBe("https://meet.example/a");
  });
});
