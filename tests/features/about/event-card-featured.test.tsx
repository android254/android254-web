import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AboutHero } from "~/features/about/about-hero";
import type { Meetup } from "~/features/about/meetup";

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

  it("is left out when there's no meetup", () => {
    render(<AboutHero actions={null} meetup={null} />);
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
  });
});
