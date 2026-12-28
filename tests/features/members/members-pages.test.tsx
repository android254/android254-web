import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { createRoutesStub, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { MemberPage } from "~/features/members/member-page";
import { readSearch, toDetails, toRow, type MemberRow } from "~/features/members/members";
import { MembersPage } from "~/features/members/members-page";
import { topics } from "../profile/profile-data";
import { member, viewer } from "./members-data";

afterEach(cleanup);

const row = toRow(member(), viewer, topics);
const details = toDetails(member(), viewer, topics, "Nairobi");

const community = { to: "/members", label: "Community" };

function openList(
  members: MemberRow[],
  address = "/members",
  props: Partial<ComponentProps<typeof MembersPage>> = {},
) {
  function Page() {
    const { search } = useLocation();
    return (
      <>
        <MembersPage
          search={readSearch(new URLSearchParams(search))}
          suggested={[]}
          members={members}
          isFirstPage
          nextPath={null}
          isListed
          hasTopics
          requestCount={0}
          {...props}
        />
        <output>{search}</output>
      </>
    );
  }
  const Stub = createRoutesStub([{ path: "/members", Component: Page }]);
  render(<Stub initialEntries={[address]} />);
}

function openMember(
  props: Partial<ComponentProps<typeof MemberPage>> = {},
  answer: () => unknown = () => new Promise(() => {}),
) {
  let sent = 0;
  const page = (
    <MemberPage
      member={details}
      talks={[]}
      hasAsked={false}
      connection={{ type: "none" }}
      back={community}
      {...props}
    />
  );
  const Stub = createRoutesStub([
    { path: "/", Component: () => page },
    {
      path: "/members/:id",
      action: () => {
        sent += 1;
        return answer();
      },
    },
  ]);
  render(<Stub />);
  return () => sent;
}

describe("Members page", () => {
  it("lists members with what they share with the viewer", () => {
    openList([row]);
    expect(screen.getByRole("link", { name: "Amani Kimani" }).getAttribute("href")).toBe(
      "/members/m1",
    );
    expect(
      screen.getByText("2 shared topics · Jetpack Compose, Kotlin Multiplatform"),
    ).toBeTruthy();
  });

  it("puts what was typed and picked in the address", async () => {
    openList([row]);
    fireEvent.change(screen.getByLabelText("Name, role or topic"), { target: { value: "kmp" } });
    fireEvent.click(screen.getByRole("radio", { name: "Mentors" }));
    await screen.findByText("?q=kmp&show=mentor");
    expect(screen.getByRole("heading", { name: "“kmp” · Mentors" })).toBeTruthy();
  });

  it("empties the form when the search is cleared", async () => {
    openList([], "/members?q=kmp&show=mentor");
    expect(screen.getByText("Nobody matches yet. Try Everyone, or another word.")).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Clear search" }));
    const field = screen.getByLabelText<HTMLInputElement>("Name, role or topic");
    await waitFor(() => expect(field.value).toBe(""));
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Everyone" }).checked).toBe(true);
  });

  it("asks someone without topics to pick some, but not during a search", () => {
    openList([row], "/members", { hasTopics: false });
    expect(screen.getByRole("link", { name: "Pick topics" }).getAttribute("href")).toBe(
      "/profile/topics",
    );
    cleanup();
    openList([row], "/members?q=kmp", { hasTopics: false });
    expect(screen.queryByRole("link", { name: "Pick topics" })).toBeNull();
  });

  it("only counts the members when they're all on the page", () => {
    openList([row]);
    expect(screen.getByText("1 member")).toBeTruthy();
    cleanup();
    openList([row], "/members", { nextPath: "/members?cursor=20" });
    expect(screen.queryByText("1 member")).toBeNull();
  });

  it("tells members who aren't listed that others can't find them", () => {
    openList([row], "/members", { isListed: false });
    expect(screen.getByRole("link", { name: "Change that" }).getAttribute("href")).toBe("/profile");
  });
});

describe("A member's page", () => {
  it("shows their topics, links and talks", () => {
    const talk = { id: "s1", eventId: "e1", title: "Compose", when: "Past · Oct 2026", about: "" };
    openMember({ talks: [talk], back: { to: "/members?q=kmp", label: "Community" } });
    expect(screen.getByRole("heading", { level: 1, name: "Amani Kimani" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Topics you share" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Compose" }).getAttribute("href")).toBe("/events/e1");
    expect(screen.getByRole("link", { name: /Community/ }).getAttribute("href")).toBe(
      "/members?q=kmp",
    );
  });

  it("asks a mentor only once, however often it's pressed", async () => {
    const sent = openMember();
    const button = screen.getByRole("button", { name: "Ask Amani to mentor you" });
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute("aria-disabled")).toBe("true"));
    fireEvent.click(button);
    expect(sent()).toBe(1);
  });

  it("says they've been asked, and hides the button", async () => {
    openMember({}, () => ({ intent: "mentor", done: true }));
    fireEvent.click(screen.getByRole("button", { name: "Ask Amani to mentor you" }));
    await screen.findByText("You’ve asked Amani to mentor you.");
    expect(screen.queryByRole("button", { name: "Ask Amani to mentor you" })).toBeNull();
  });

  it("says when asking failed, and can be tried again", async () => {
    openMember({}, () => ({ intent: "mentor", problem: "failed" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask Amani to mentor you" }));
    await screen.findByText("Couldn’t send your request");
    expect(screen.getByRole("button", { name: "Ask Amani to mentor you" })).toBeTruthy();
  });

  it("only offers mentoring for members who accept it", () => {
    openMember({ member: { ...details, acceptsMentees: false } });
    expect(screen.queryByRole("button", { name: "Ask Amani to mentor you" })).toBeNull();
  });

  it("leaves out the talks when there are none, and says when they couldn't be loaded", () => {
    openMember();
    expect(screen.queryByRole("heading", { name: "Talks" })).toBeNull();
    cleanup();
    openMember({ talks: null });
    expect(screen.getByText("Couldn’t load the talks")).toBeTruthy();
  });

  // Closed popovers are hidden, and jsdom doesn't open them.
  const report = () => {
    fireEvent.click(screen.getByRole("radio", { name: "Spam", hidden: true }));
    fireEvent.click(screen.getByRole("button", { name: "Send report", hidden: true }));
  };

  it("thanks for a report, and hides the button", async () => {
    openMember({}, () => ({ intent: "report", done: true }));
    report();
    await screen.findByText(/^Report sent/);
    expect(screen.queryByRole("button", { name: "Report Amani" })).toBeNull();
  });

  it("says when a report or a block failed", async () => {
    openMember({}, () => ({ intent: "report", problem: "failed" }));
    report();
    expect(await screen.findByText("That didn’t work")).toBeTruthy();
    cleanup();
    openMember({ result: { intent: "block", problem: "failed" } });
    expect(screen.getAllByText("That didn’t work")).toHaveLength(1);
  });
});
