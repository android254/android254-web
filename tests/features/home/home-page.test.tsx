import { cleanup, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { HomePage } from "~/features/home/home-page";
import type { MeetupTalk } from "~/features/meetup/meetup";
import { january } from "../meetup/meetup-data";

afterEach(cleanup);

const talk = (id: string): MeetupTalk => ({ ...january.talks[0]!, id, title: `Talk ${id}` });

type Props = Partial<Parameters<typeof HomePage>[0]>;

function open(props: Props = {}) {
  const Page = () => <HomePage meetup={january} signedIn={false} rsvp={null} {...props} />;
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
    expect(ticket.getByText("iHub Nairobi, Senteu Plaza")).toBeDefined();
    expect(ticket.getByText("9:30 AM EAT")).toBeDefined();
    expect(ticket.getByText("Free · 38 seats left")).toBeDefined();
    expect(ticket.getByText("42 going")).toBeDefined();
    expect(talksIn(ticket)).toEqual([
      "9:45 AMTalk 1Wanjiru Kamau, Otieno Were",
      "9:45 AMTalk 2Wanjiru Kamau, Otieno Were",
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

  it("shows whether the member is going, and leads to the event", () => {
    const ticket = open({ signedIn: true, rsvp: { status: "going" } });
    expect(ticket.getByText("You’re going")).toBeDefined();
    expect(linkTo("View event and sessions")).toBe("/events/evt");
    expect(ticket.queryByText("Your talk")).toBeNull();
    cleanup();
    open({ signedIn: true, rsvp: { status: "none" } });
    expect(screen.getByRole("button", { name: "RSVP" })).toBeDefined();
  });

  it("tells organisers they're organising instead of giving an RSVP", () => {
    const ticket = open({ signedIn: true, rsvp: { status: "organising" } });
    expect(ticket.getByText("You’re organising")).toBeDefined();
    expect(ticket.queryByRole("button")).toBeNull();
  });

  it("invites visitors to join, and takes members to the events", () => {
    open();
    expect(linkTo("Join the community")).toBe("/sign-in");
    cleanup();
    open({ signedIn: true });
    expect(screen.queryByText("Join the community")).toBeNull();
    expect(linkTo("See all events")).toBe("/events");
  });

  it("leads to the other pages", () => {
    open();
    expect(linkTo("Meet the community")).toBe("/about");
    expect(linkTo("Sponsor a meetup")).toBe("/sponsor");
    expect(linkTo("Make a gift")).toBe("/donate");
  });
});
