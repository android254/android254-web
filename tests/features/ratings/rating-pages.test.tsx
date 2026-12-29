import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { FeedbackPage } from "~/features/ratings/feedback-page";
import { RateMeetup } from "~/features/ratings/rate-meetup";
import type { FeedbackComment } from "~/features/ratings/ratings";
import { feedback, mine, rated, tooFew } from "./ratings-data";

// jsdom doesn't have them.
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

function open(page: ReactNode) {
  const Stub = createRoutesStub([{ path: "/", Component: () => page }]);
  render(<Stub />);
}

const button = (name: string) => screen.queryByRole<HTMLButtonElement>("button", { name });
const row = (name: RegExp) => within(screen.getByRole("radiogroup", { name }));
const face = (name: RegExp, label: string) =>
  row(name).getByRole<HTMLInputElement>("radio", { name: label });

describe("Rating a meetup", () => {
  it("has five faces for each talk and the meetup", () => {
    open(<RateMeetup mine={mine()} lastDay="Fri 29 Jan" />);
    expect(row(/Wanjiru Kamau, Otieno Were.*Ktor in anger/)).toBeTruthy();
    expect(row(/Organisers.*Opening words/)).toBeTruthy();
    for (const label of ["Not for me", "Meh", "Okay", "Good", "Loved it!"]) {
      expect(face(/The meetup overall/, label).checked).toBe(false);
    }
  });

  it("can only be sent once something is picked", () => {
    open(<RateMeetup mine={mine()} lastDay="Fri 29 Jan" />);
    expect(button("Send feedback")?.disabled).toBe(true);
    fireEvent.click(face(/Ktor in anger/, "Loved it!"));
    expect(button("Send feedback")?.disabled).toBe(false);
    fireEvent.click(face(/Ktor in anger/, "No rating"));
    expect(button("Send feedback")?.disabled).toBe(true);
  });

  it("starts from what was sent before", () => {
    open(<RateMeetup mine={rated} lastDay="Fri 29 Jan" />);
    expect(face(/Ktor in anger/, "Loved it!").checked).toBe(true);
    expect(face(/The meetup overall/, "Good").checked).toBe(true);
    expect(screen.getByDisplayValue("Great demo")).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "No" }).checked).toBe(true);
    expect(button("Save changes")?.disabled).toBe(true);
  });

  it("keeps what was picked when sending fails", () => {
    const sent = { stars: 2, comment: "Too hot", firstMeetup: true, sessions: [] };
    open(<RateMeetup mine={mine()} lastDay="Fri 29 Jan" result={{ problem: "failed", sent }} />);
    expect(screen.getByRole("alert").textContent).toContain("Check your connection");
    expect(face(/The meetup overall/, "Meh").checked).toBe(true);
    expect(screen.getByDisplayValue("Too hot")).toBeTruthy();
  });
});

describe("Feedback", () => {
  const back = { to: "/", label: "Back" };
  const page = (comments: FeedbackComment[]) => (
    <FeedbackPage
      reader="screening"
      title="Ktor in anger"
      about="24 Jan 2027"
      back={back}
      feedback={feedback({ comments })}
    />
  );

  it("shows the numbers and what people said", () => {
    open(<FeedbackPage reader="speaker" title="Talk" about="" back={back} feedback={feedback()} />);
    expect(screen.getByText("4.6")).toBeTruthy();
    expect(screen.getByText("69% · 40 people")).toBeTruthy();
    expect(screen.getByText("2% · 1 person")).toBeTruthy();
    expect(screen.getByText("The foldable demo made it click.")).toBeTruthy();
    expect(button("Hide")).toBeNull();
  });

  it("says when too few have rated", () => {
    open(<FeedbackPage reader="speaker" title="Talk" about="" back={back} feedback={tooFew} />);
    expect(screen.getByRole("heading", { name: "Not enough ratings yet" })).toBeTruthy();
    expect(screen.queryByText("What people said")).toBeNull();
  });

  it.each([
    ["PENDING", "Waiting for you", true, true],
    ["APPROVED", "Shown to the speaker", false, true],
    ["HIDDEN", "Hidden", true, false],
  ] as const)("lets an organiser screen a comment: %s", (status, label, canShow, canHide) => {
    open(page([{ id: "c1", text: "Nice", status }]));
    expect(screen.getByText(label)).toBeTruthy();
    expect(Boolean(button("Show to speaker"))).toBe(canShow);
    expect(Boolean(button("Hide"))).toBe(canHide);
  });
});
