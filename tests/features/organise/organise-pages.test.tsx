import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { answersOf } from "~/features/organise/meetup-answers";
import { MeetupForm, type MeetupFormResult } from "~/features/organise/meetup-form";
import { MeetupPage } from "~/features/organise/meetup-page";
import { MyMeetups } from "~/features/organise/my-meetups";
import { agenda, event, meetup, venue } from "./organise-data";

// jsdom doesn't have it.
beforeAll(() => {
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

function open(page: ReactNode) {
  const Stub = createRoutesStub([{ path: "/", Component: () => page }]);
  render(<Stub />);
}

const button = (name: string) => screen.queryByRole("button", { name });

describe("Your meetups", () => {
  it("groups them, and points out the ones to announce", () => {
    const meetups = [
      meetup({ id: "a", title: "Draft one" }),
      meetup({ id: "b", title: "Next one", stage: "upcoming", goingCount: 12 }),
      meetup({ id: "c", title: "Old one", stage: "past" }),
    ];
    open(<MyMeetups meetups={meetups} calendarFeed={null} wasRemoved={false} />);
    const row = (title: string) => screen.getByText(title).closest("li")?.textContent;
    expect(row("Draft one")).toContain("Draft");
    expect(row("Next one")).toContain("12 of 80 seats takenNot announced yet");
    expect(row("Old one")).toContain("Ended");
  });

  it("offers the calendar to calendar apps", () => {
    const feed = "https://api.test/functions/v1/calendar/meetups.ics";
    open(<MyMeetups meetups={[]} calendarFeed={feed} wasRemoved={false} />);
    const apple = screen.getByRole("link", { name: "Apple Calendar or Outlook" });
    expect(apple.getAttribute("href")).toBe("webcal://api.test/functions/v1/calendar/meetups.ics");
    const google = screen.getByRole("link", { name: "Google Calendar" });
    expect(new URL(google.getAttribute("href") ?? "").searchParams.get("cid")).toBe(
      apple.getAttribute("href"),
    );
  });
});

describe("A meetup", () => {
  it("starts with checking people in on the day, when there's a door", () => {
    const link = () => screen.queryByRole("link", { name: "Check people in" });
    const show = (changes: Parameters<typeof meetup>[0]) => {
      cleanup();
      open(<MeetupPage agenda={agenda()} meetup={meetup({ stage: "upcoming", ...changes })} />);
    };
    show({ isToday: true });
    expect(link()?.getAttribute("href")).toBe("/organise/evt/check-in");
    show({ isToday: false });
    expect(link()).toBeNull();
    show({ isToday: true, venue: null });
    expect(link()).toBeNull();
  });

  it("can be published, edited, copied and removed as a draft", () => {
    open(<MeetupPage agenda={agenda()} meetup={meetup()} />);
    expect(button("Publish")).toBeTruthy();
    expect(button("Remove")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Copy" }).getAttribute("href")).toBe(
      "/organise/new?from=evt",
    );
    expect(button("Cancel meetup")).toBeNull();
    expect(button("Announce it")).toBeNull();
  });

  it("can be announced and cancelled, but not removed, when people are going", () => {
    open(<MeetupPage agenda={agenda()} meetup={meetup({ stage: "upcoming", goingCount: 12 })} />);
    expect(button("Announce it")).toBeTruthy();
    expect(button("Cancel meetup")).toBeTruthy();
    expect(button("Remove")).toBeNull();
    expect(screen.getByText("Members haven’t been told about it yet.")).toBeTruthy();
    expect(
      screen.getByText(
        "New meetup on Fri 20 Feb at 9:00 AM EAT, at iHub Nairobi. RSVP to save your spot.",
      ),
    ).toBeTruthy();
  });

  it("lists the agenda, with one way to change it", () => {
    open(<MeetupPage agenda={agenda()} meetup={meetup()} />);
    expect(screen.getByText("Ktor in anger")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit the agenda" }).getAttribute("href")).toBe(
      "/organise/evt/agenda",
    );
    cleanup();
    open(<MeetupPage agenda={agenda({ items: [] })} meetup={meetup()} />);
    expect(screen.getByRole("link", { name: "Add a session" }).getAttribute("href")).toBe(
      "/organise/evt/agenda/new-session",
    );
    cleanup();
    open(<MeetupPage agenda={agenda({ canRun: false })} meetup={meetup()} />);
    expect(screen.queryByRole("link", { name: "Edit the agenda" })).toBeNull();
    expect(screen.getByText(/^Only this meetup’s own organisers/)).toBeTruthy();
  });

  it("links to its feedback once it's over", () => {
    open(<MeetupPage agenda={agenda()} meetup={meetup({ stage: "past", goingCount: 12 })} />);
    expect(screen.getByRole("link", { name: "See feedback" }).getAttribute("href")).toBe(
      "/organise/evt/feedback",
    );
    cleanup();
    open(<MeetupPage agenda={agenda()} meetup={meetup({ stage: "upcoming" })} />);
    expect(screen.queryByRole("link", { name: "See feedback" })).toBeNull();
  });

  it("is only announced once", () => {
    open(
      <MeetupPage agenda={agenda()} meetup={meetup({ stage: "upcoming", isAnnounced: true })} />,
    );
    expect(button("Announce it")).toBeNull();
    expect(screen.getByText("Members have been told about it.")).toBeTruthy();
  });

  it("can only be copied once it's cancelled with people going", () => {
    open(<MeetupPage agenda={agenda()} meetup={meetup({ stage: "cancelled", goingCount: 12 })} />);
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
    expect(screen.getByRole("link", { name: "Copy" })).toBeTruthy();
    expect(button("Cancel meetup")).toBeNull();
    expect(button("Remove")).toBeNull();
  });

  it("says a saved draft is still hidden", () => {
    open(<MeetupPage agenda={agenda()} meetup={meetup()} done="saved" />);
    expect(screen.getByText("Nobody else sees it until you publish it.")).toBeTruthy();
  });

  it("says how many were told", () => {
    open(
      <MeetupPage
        agenda={agenda()}
        meetup={meetup({ stage: "upcoming" })}
        done="announced"
        notified={1}
      />,
    );
    expect(screen.getByText("1 member was notified.")).toBeTruthy();
  });

  it("explains what the backend refuses", () => {
    open(
      <MeetupPage
        agenda={agenda()}
        meetup={meetup()}
        result={{ action: "remove", problem: "refused" }}
      />,
    );
    expect(screen.getByText(/Someone has RSVP’d/)).toBeTruthy();
  });
});

describe("The form", () => {
  const form = (result?: MeetupFormResult) => (
    <MeetupForm
      title="Edit meetup"
      intro="Change it."
      back={{ to: "/organise", label: "Your meetups" }}
      action="/organise/evt/edit"
      save="Save changes"
      answers={answersOf(event())}
      posterUrl={null}
      today="2099-01-01"
      chapters={[{ id: "chp_nairobi", name: "Nairobi" }]}
      venues={[venue]}
      topics={event().topics}
      team={[{ id: "amani", displayName: "Amani Kimani", avatarUrl: null }]}
      result={result}
    />
  );
  const save = () => screen.getByRole<HTMLButtonElement>("button", { name: "Save changes" });

  it("opens filled in, and saves once something changes", () => {
    open(form());
    expect(screen.getByLabelText<HTMLInputElement>("Title (required)").value).toBe("Compose night");
    expect(screen.getByLabelText<HTMLInputElement>("Starts (required)").value).toBe("09:00");
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Amani Kimani" }).checked).toBe(
      true,
    );
    expect(save().disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: "Amani Kimani" }));
    expect(save().disabled).toBe(false);
  });

  it("moves to the first problem", () => {
    open(form({ errors: { end: "It has to end after it starts" } }));
    expect(document.activeElement).toBe(screen.getByLabelText("Ends (required)"));
    expect(screen.getByText("It has to end after it starts")).toBeTruthy();
  });
});
