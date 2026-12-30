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
    { path: "/events", Component: () => page },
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
    open(
      <EventsPage
        meetups={{ upcoming: [summary, online], past: [past] }}
        goingTo={["evt"]}
        today="2027-01-10"
      />,
    );
    const row = (title: string) => screen.getByText(title).closest("li")?.textContent;
    expect(row("January meetup")).toContain("42 going · 4 sessions");
    expect(row("January meetup")).toContain("You’re going");
    expect(row("KMP hour")).toContain("Online");
    expect(row("KMP hour")).not.toContain("You’re going");
    expect(row("December meetup")).not.toContain("going");
    expect(screen.getByText("January meetup").getAttribute("href")).toBe("/events/evt");
  });

  it("says when there's nothing planned, and when it couldn't be loaded", () => {
    open(<EventsPage meetups={{ upcoming: [], past: [] }} goingTo={[]} today="2027-01-10" />);
    expect(screen.getByText(/next date isn’t set/)).toBeTruthy();
    expect(screen.queryByText("Past")).toBeNull();
    cleanup();
    open(<EventsPage meetups={null} goingTo={[]} today="2027-01-10" />);
    expect(screen.getByText("Couldn’t load the events")).toBeTruthy();
  });
});

describe("The calendar", () => {
  const february = {
    ...summary,
    id: "feb",
    title: "February meetup",
    startsAt: "2027-02-27T06:30:00.000Z",
  };
  const page = (
    <EventsPage
      meetups={{ upcoming: [summary, february], past: [] }}
      goingTo={[]}
      today="2027-01-10"
    />
  );
  const january24 = () => screen.getByRole("link", { name: "Sunday, January 24, 1 event" });

  it("shows only the picked day's events, then all of them again", async () => {
    open(page);
    fireEvent.click(january24());
    expect(await screen.findByRole("heading", { name: "Sunday, January 24" })).toBeTruthy();
    expect(screen.getByText("January meetup")).toBeTruthy();
    expect(screen.queryByText("February meetup")).toBeNull();
    fireEvent.click(january24());
    expect(await screen.findByText("February meetup")).toBeTruthy();
  });

  it("goes to other months, and back from one without events", async () => {
    open(page);
    fireEvent.click(screen.getByText("Next month"));
    expect(await screen.findByText("February 2027")).toBeTruthy();
    fireEvent.click(screen.getByText("Next month"));
    expect(await screen.findByText(/No events in March 2027 yet/)).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "See the next one" }));
    expect(await screen.findByRole("heading", { name: "Sunday, January 24" })).toBeTruthy();
  });

  it("puts the 1st under its weekday without an inline style, which the live site blocks", () => {
    open(page);
    expect(screen.getByText("1").closest("ol")?.dataset.blanks).toBe("5");
    expect(document.querySelector("[style]")).toBeNull();
  });

  it("shows the whole year to pick a month from", async () => {
    open(page);
    fireEvent.click(screen.getByText("January 2027"));
    fireEvent.click(await screen.findByRole("link", { name: "Feb1 event" }));
    expect(
      await screen.findByRole("link", { name: "Saturday, February 27, 1 event" }),
    ).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("February 2027");
  });

  it("says which days the member is going to, and which are over", () => {
    const past = { ...summary, id: "old", startsAt: "2027-01-05T06:30:00.000Z", isOver: true };
    open(
      <EventsPage
        meetups={{ upcoming: [summary], past: [past] }}
        goingTo={["evt"]}
        today="2027-01-10"
      />,
    );
    expect(
      screen.getByRole("link", { name: "Sunday, January 24, 1 event, you’re going" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Tuesday, January 5, 1 event, past or cancelled" }),
    ).toBeTruthy();
    expect(screen.getByText("Next one in 14 days")).toBeTruthy();
  });
});

describe("An event", () => {
  const page = (changes = {}, managePath: string | null = null) => (
    <EventPage
      event={{ ...details, ...changes }}
      rsvp={managePath ? { status: "organising" } : null}
      signedIn={false}
      managePath={managePath}
    />
  );

  it.each([
    [false, "Rate this meetup"],
    [true, "Change your ratings"],
  ])("lets members rate it once it's over", (isRated, name) => {
    const rating = { path: "/events/evt/rate", lastDay: "Fri 29 Jan", isRated };
    const event = { ...details, isOver: true };
    open(
      <EventPage
        event={event}
        rsvp={{ status: "going" }}
        signedIn
        managePath={null}
        rating={rating}
        ratingNotice="sent"
      />,
    );
    expect(screen.getByRole("link", { name }).getAttribute("href")).toBe("/events/evt/rate");
    expect(screen.getByText("Until Fri 29 Jan. About 30 seconds.")).toBeTruthy();
    expect(screen.getByText("Thanks for your feedback")).toBeTruthy();
  });

  it("lets its organisers manage it instead of giving an RSVP", () => {
    open(page({}, "/organise/evt"));
    expect(screen.getByText("You’re organising")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Manage meetup" }).getAttribute("href")).toBe(
      "/organise/evt",
    );
    expect(screen.queryByRole("link", { name: "RSVP" })).toBeNull();
  });

  it("says when and where it is, who's going, and what's on", () => {
    open(page());
    for (const text of [
      "Sun 24 Jan 2027",
      "9:30 AM – 1:00 PM EAT. Doors open at 9:00 AM.",
      "iHub Nairobi, Senteu Plaza",
      "42 going",
      "Free · 38 seats left",
      "Ktor in anger",
      "Panel · Hall A",
      "What broke, and why.",
      "Kasha Health",
      "Jetpack Compose",
      "Njeri Mwangi",
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByRole("list", { name: "Speakers" }).textContent).toBe(
      "WKWanjiru KamauAndroid lead, Safaricom",
    );
  });

  it("doesn't count a break as a session, and says a shared room once", () => {
    const [talk] = details.sessions;
    const tea = { ...talk, id: "tea", title: "Tea break", isBreak: true, room: null, speakers: [] };
    open(page({ sessions: [talk, tea, { ...talk, id: "two" }] }));
    expect(screen.getByText("2 sessions · Hall A")).toBeTruthy();
    expect(screen.getAllByText("Panel")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Tea break" })).toBeTruthy();
  });

  it("gives each session's room when they differ", () => {
    const [talk] = details.sessions;
    open(page({ sessions: [talk, { ...talk, id: "two", room: "Hall B" }] }));
    expect(screen.getByText("2 sessions")).toBeTruthy();
    expect(screen.getByText("Panel · Hall A")).toBeTruthy();
    expect(screen.getByText("Panel · Hall B")).toBeTruthy();
  });

  it("leaves out when doors open if it's when the meetup starts", () => {
    open(page({ doorsOpen: null }));
    expect(screen.getByText("9:30 AM – 1:00 PM EAT")).toBeTruthy();
  });

  it("only gives the call's link when there is one", () => {
    open(page({ venue: null }));
    expect(screen.getByText("RSVP to get the link.")).toBeTruthy();
    cleanup();
    open(page({ venue: null, joinUrl: "https://meet.example/a" }));
    expect(screen.getByText("Join the call").getAttribute("href")).toBe("https://meet.example/a");
  });
});

describe("Saving a session", () => {
  const page = (saved: { savedIds: string[]; counts: Record<string, number> } | null) => (
    <EventPage event={details} rsvp={null} signedIn managePath={null} saved={saved} />
  );
  const bookmark = () => screen.queryByRole("button", { name: "Save Ktor in anger" });

  it("has a bookmark for members only", async () => {
    const sent = open(page({ savedIds: [], counts: {} }));
    expect(bookmark()?.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Save Ktor in anger" }));
    await waitFor(() => expect(sent).toEqual([["evt", "save"]]));
    cleanup();
    open(page({ savedIds: ["ses"], counts: {} }));
    expect(bookmark()?.getAttribute("aria-pressed")).toBe("true");
    cleanup();
    open(page(null));
    expect(bookmark()).toBeNull();
  });

  it("tells its speaker how many people did", () => {
    open(page({ savedIds: [], counts: { ses: 1 } }));
    expect(screen.getByText("1 person saved your session")).toBeTruthy();
    expect(bookmark()).toBeNull();
  });
});
