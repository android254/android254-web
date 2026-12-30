import { cleanup, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { AboutHero } from "~/features/about/about-hero";
import { eventPath, eventsPath, type Meetup, type Rsvp } from "~/features/meetup/meetup";
import { january } from "../meetup/meetup-data";

afterEach(cleanup);

const meetup: Meetup = { ...january, talks: [] };

function renderHero(shown: Meetup | null, rsvp: Rsvp | null = null) {
  const Stub = createRoutesStub([
    { path: "/", Component: () => <AboutHero actions={null} meetup={shown} rsvp={rsvp} /> },
  ]);
  render(<Stub />);
}

function renderCard(changes: Partial<Meetup> = {}) {
  renderHero({ ...meetup, ...changes });
  return screen.getByRole("article", { name: "January meetup" });
}

describe("Next meetup card", () => {
  it("says when and where it is, and who's going", () => {
    const card = renderCard();
    expect(card.querySelector("time")?.dateTime).toBe("2027-01-24T06:30:00.000Z");
    expect(screen.getByText("24 Jan 2027")).toBeTruthy();
    expect(screen.getByText("iHub Nairobi, Senteu Plaza · 9:30 AM EAT")).toBeTruthy();
    expect(screen.getByText("Free · 38 seats left")).toBeTruthy();
    expect(screen.getByText("42 going")).toBeTruthy();
    expect(screen.getByText("4 sessions")).toBeTruthy();
  });

  it.each([
    [null, "Free"],
    [1, "Free · 1 seat left"],
    [0, "Full"],
  ])("with %j seats left says %j", (seatsLeft, label) => {
    renderCard({ seatsLeft });
    expect(screen.getByText(label)).toBeTruthy();
  });

  it.each([
    [38, "RSVP: it’s free"],
    [null, "RSVP: it’s free"],
    [0, "Join the waitlist"],
  ])("with %j seats left links to the meetup with %j", (seatsLeft, name) => {
    const card = renderCard({ seatsLeft });
    const link = within(card).getByRole("link", { name });
    expect(link.getAttribute("href")).toBe(eventPath(meetup.id));
  });

  it.each([
    ["the next meetup", meetup, eventPath(meetup.id)],
    ["the events without one", null, eventsPath],
  ])("opens %s from the top of the page", (_, shown, path) => {
    renderHero(shown);
    const link = screen.getByRole("link", { name: "Join the next meetup" });
    expect(link.getAttribute("href")).toBe(path);
  });

  it.each<[string, Rsvp]>([
    ["You’re going", { status: "going" }],
    ["You’re number 3 on the waitlist", { status: "waitlisted", position: 3 }],
    ["You’re organising", { status: "organising" }],
  ])("says %j instead of inviting them again, also when it's full", (label, rsvp) => {
    renderHero({ ...meetup, seatsLeft: 0 }, rsvp);
    const card = screen.getByRole("article", { name: "January meetup" });
    expect(within(card).getByText(label)).toBeTruthy();
    const links = screen.getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["See all events", eventsPath],
      ["View event", eventPath(meetup.id)],
    ]);
  });

  it("still invites a member who hasn't answered", () => {
    renderHero(meetup, { status: "none" });
    expect(screen.getByRole("link", { name: "Join the next meetup" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "RSVP: it’s free" })).toBeTruthy();
  });

  it("says when it's online", () => {
    renderCard({ venue: null });
    expect(screen.getByText("Online · 9:30 AM EAT")).toBeTruthy();
  });

  it("leaves out counts that are still zero", () => {
    renderCard({ goingCount: 0, sessionCount: 1 });
    expect(screen.queryByText(/going/)).toBeNull();
    expect(screen.getByText("1 session")).toBeTruthy();
  });

  it("says the date is to be confirmed when there's no meetup to show", () => {
    renderHero(null);
    const card = screen.getByRole("article", { name: "Android254 & Kotlin Meetup" });
    expect(within(card).getByText("Upcoming meetup · Date TBC")).toBeTruthy();
    expect(within(card).getByText("Venue and speakers coming soon")).toBeTruthy();
    expect(within(card).queryByText(/Free|going|session/)).toBeNull();
    expect(within(card).queryByRole("link")).toBeNull();
  });
});
