import { cleanup, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { HomePage } from "~/features/home/home-page";
import type { Meetup, MeetupTalk } from "~/features/meetup/meetup";

afterEach(cleanup);

const talk = (id: string): MeetupTalk => ({
  id,
  title: `Talk ${id}`,
  time: "09:45 AM",
  speakers: ["Wanjiru Kamau", "Otieno Were"],
});
const january: Meetup = {
  title: "January meetup",
  startsAt: "2027-01-24T06:30:00.000Z",
  date: "Jan 24, 2027",
  time: "09:30 AM EAT",
  day: { month: "Jan", date: "24", weekday: "Sun" },
  venue: "iHub Nairobi",
  seatsLeft: 38,
  goingCount: 42,
  sessionCount: 2,
  talks: [talk("1"), talk("2")],
};

type Props = Partial<Parameters<typeof HomePage>[0]>;

function open(props: Props = {}) {
  const Page = () => <HomePage meetup={january} signedIn={false} playStoreUrl={null} {...props} />;
  const Stub = createRoutesStub([{ path: "/", Component: Page }]);
  render(<Stub />);
  return within(screen.getByRole("article"));
}

const linkTo = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
const talksIn = (ticket: ReturnType<typeof open>) =>
  ticket.getAllByRole("listitem").map((it) => it.textContent);

describe("Home page", () => {
  it("shows the next meetup and its talks", () => {
    const ticket = open();
    expect(ticket.getByRole("heading", { name: "January meetup" })).toBeDefined();
    expect(ticket.getByText("iHub Nairobi")).toBeDefined();
    expect(ticket.getByText("09:30 AM EAT")).toBeDefined();
    expect(ticket.getByText("Free · 38 seats left")).toBeDefined();
    expect(talksIn(ticket).slice(0, 2)).toEqual([
      "09:45 AMTalk 1Wanjiru Kamau, Otieno Were",
      "09:45 AMTalk 2Wanjiru Kamau, Otieno Were",
    ]);
  });

  it("counts the talks that don't fit", () => {
    const ticket = open({ meetup: { ...january, talks: ["1", "2", "3", "4"].map(talk) } });
    expect(ticket.queryByText("Talk 4")).toBeNull();
    expect(ticket.getByText("And 1 more talk")).toBeDefined();
  });

  it("says the date is to be confirmed without a meetup, and still asks for talks", () => {
    const ticket = open({ meetup: null });
    expect(ticket.getByRole("heading", { name: "Date to be confirmed" })).toBeDefined();
    expect(talksIn(ticket)).toHaveLength(1);
    expect(linkTo("Your talk")).toBe("/speak");
  });

  it("links to the app once it's out, while there are seats", () => {
    const save = "Save your place in the app";
    expect(open().queryByText(save)).toBeNull();
    cleanup();
    open({ playStoreUrl: "https://play.example" });
    expect(linkTo(save)).toBe("https://play.example");
    cleanup();
    const full = open({
      playStoreUrl: "https://play.example",
      meetup: { ...january, seatsLeft: 0 },
    });
    expect(full.getByText("Full")).toBeDefined();
    expect(full.queryByText(save)).toBeNull();
  });

  it("invites visitors to join, and takes members to their talks", () => {
    open();
    expect(linkTo("Join the community")).toBe("/sign-in");
    cleanup();
    open({ signedIn: true });
    expect(screen.queryByText("Join the community")).toBeNull();
    expect(linkTo("My talks")).toBe("/speak/talks");
  });

  it("leads to the other pages", () => {
    open();
    expect(linkTo("Meet the community")).toBe("/about");
    expect(linkTo("Sponsor a meetup")).toBe("/sponsor");
    expect(linkTo("Make a gift")).toBe("/donate");
  });
});
