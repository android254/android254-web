import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AboutHero } from "~/features/about/about-hero";
import type { Meetup } from "~/features/meetup/meetup";

afterEach(cleanup);

const meetup: Meetup = {
  title: "January meetup",
  startsAt: "2027-01-24T06:30:00.000Z",
  date: "Jan 24, 2027",
  time: "09:30 AM EAT",
  venue: "iHub Nairobi, Senteu Plaza",
  seatsLeft: 38,
  goingCount: 42,
  sessionCount: 4,
  day: { month: "Jan", date: "24", weekday: "Sun" },
  talks: [],
};

function renderCard(changes: Partial<Meetup> = {}) {
  render(<AboutHero actions={null} meetup={{ ...meetup, ...changes }} />);
  return screen.getByRole("article", { name: "January meetup" });
}

describe("Next meetup card", () => {
  it("says when and where it is, and who's going", () => {
    const card = renderCard();
    expect(card.querySelector("time")?.dateTime).toBe("2027-01-24T06:30:00.000Z");
    expect(screen.getByText("Jan 24, 2027")).toBeTruthy();
    expect(screen.getByText("iHub Nairobi, Senteu Plaza · 09:30 AM EAT")).toBeTruthy();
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

  it("says when it's online", () => {
    renderCard({ venue: null });
    expect(screen.getByText("Online · 09:30 AM EAT")).toBeTruthy();
  });

  it("leaves out counts that are still zero", () => {
    renderCard({ goingCount: 0, sessionCount: 1 });
    expect(screen.queryByText(/going/)).toBeNull();
    expect(screen.getByText("1 session")).toBeTruthy();
  });

  it("says the date is to be confirmed when there's no meetup to show", () => {
    render(<AboutHero actions={null} meetup={null} />);
    const card = screen.getByRole("article", { name: "Android254 & Kotlin Meetup" });
    expect(within(card).getByText("Upcoming meetup · Date TBC")).toBeTruthy();
    expect(within(card).getByText("Venue and speakers coming soon")).toBeTruthy();
    expect(within(card).queryByText(/Free|going|session/)).toBeNull();
  });
});
