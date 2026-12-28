import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createRoutesStub, data, redirect } from "react-router";
import { MyTalks } from "~/features/speak/my-talks";
import { SpeakPitch } from "~/features/speak/speak-pitch";
import type { Talk } from "~/features/speak/talk";
import { TalkSubmitted } from "~/features/speak/talk-submitted";
import TalkFormRoute from "~/routes/talk-form";
import { panelist, talk } from "./talk-api";

// jsdom has no layout, so it can't scroll.
Element.prototype.scrollIntoView = () => {};
afterEach(cleanup);

const viewer = { name: "Zawadi Ochieng", photoUrl: null };
const sent = { type: "SUBMITTED", at: "2027-01-11T21:30:00Z" } as const;
const topics = ["Compose", "Kotlin", "Ktor", "Testing"].map((name) => ({ id: name, name }));

async function openStep(step: string, draft: Partial<Talk> = {}, action?: () => unknown) {
  const Stub = createRoutesStub([
    {
      path: "/speak/:step",
      Component: TalkFormRoute as never,
      loader: () => ({ talk: talk(draft), topics, playStoreUrl: null }),
      action,
    },
  ]);
  render(<Stub initialEntries={[`/speak/${step}?talk=t1`]} />);
  await screen.findByRole("heading", { level: 1 });
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const field = (name: string | RegExp) => screen.getByRole<HTMLInputElement>("textbox", { name });

describe("talk form", () => {
  it.each([
    ["pitch", "Got a code story? Share it.", "Step 1 of 4 · The pitch", 0.25],
    ["content", "What will people learn?", "Step 2 of 4 · Content", 0.5],
    ["experience", "Your speaking experience", "Step 3 of 4 · Experience", 0.75],
    ["materials", "Add your materials", "Step 4 of 4 · Materials", 1],
  ])("%s shows its title and progress", async (step, heading, progress, position) => {
    await openStep(step);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeDefined();
    const bar = screen.getByRole<HTMLProgressElement>("progressbar", { name: progress });
    expect(bar.position).toBe(position);
  });

  it("fills in a saved draft", async () => {
    await openStep("pitch", { title: "Ktor in anger", format: "WORKSHOP", topicIds: ["Ktor"] });
    expect(field(/Talk title/).value).toBe("Ktor in anger");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: /^Workshop/ }).checked).toBe(true);
    const picked = screen.getAllByRole<HTMLInputElement>("checkbox").filter((it) => it.checked);
    expect(picked.map((it) => it.value)).toEqual(["Ktor"]);
  });

  it("goes back from every step but the first", async () => {
    await openStep("pitch");
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    cleanup();
    await openStep("content");
    expect(screen.getByRole("button", { name: "Back" })).toBeDefined();
  });

  it("starts the next step at its title", async () => {
    await openStep("pitch", {}, () => redirect("/speak/content?talk=t1"));
    press("Continue");
    const title = await screen.findByRole("heading", { name: "What will people learn?" });
    await waitFor(() => expect(document.activeElement).toBe(title));
  });

  it("says what's wrong, starting at the first problem", async () => {
    const errors = { abstract: "Write an abstract", level: "Choose an audience level" };
    await openStep("content", {}, () => data({ errors }, 422));
    fireEvent.change(field("Takeaway 1"), { target: { value: "Still here" } });
    press("Continue");
    await screen.findByText("Write an abstract");
    expect(screen.getByText("Choose an audience level")).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(field(/Abstract/)));
    expect(field("Takeaway 1").value).toBe("Still here");
  });

  it("says when the draft is saved", async () => {
    await openStep("pitch", {}, () => ({ saved: true }));
    press("Save draft");
    expect(await screen.findByText("Draft saved")).toBeDefined();
  });

  it("keeps what was typed when saving fails", async () => {
    await openStep("pitch", {}, () => data({ problem: "save" }, 503));
    fireEvent.change(field(/Talk title/), { target: { value: "My talk" } });
    press("Save draft");
    expect(await screen.findByText("Couldn’t save your draft")).toBeDefined();
    expect(field(/Talk title/).value).toBe("My talk");
  });

  it("takes up to three takeaways", async () => {
    await openStep("content", { outline: "One\nTwo" });
    expect(field("Takeaway 2").value).toBe("Two");
    press("Add a takeaway");
    await waitFor(() => expect(document.activeElement).toBe(field("Takeaway 3")));
    expect(screen.queryByRole("button", { name: "Add a takeaway" })).toBeNull();
  });

  it("shows a panel's speakers and the members that can still be invited", async () => {
    const [wanjiru, otieno] = [panelist({ status: "ACCEPTED" }), panelist({}, "Otieno Were")];
    const members = [wanjiru.member, otieno.member];
    await openStep("panel", { format: "PANEL", panelists: [wanjiru] }, () => ({
      search: { query: "we", members },
    }));
    expect(screen.getByRole("progressbar", { name: "Step 2 of 4 · Panel speakers" })).toBeDefined();
    const invited = within(screen.getByRole("region", { name: "Invited speakers" }));
    expect(invited.getByText("Accepted")).toBeDefined();
    press("Search");
    const found = within(await screen.findByRole("list", { name: "Members found" }));
    expect(found.getAllByRole("button").map((it) => it.textContent)).toEqual([
      "Invite Otieno Were",
    ]);
  });

  it("still sends the saved role after a search", async () => {
    await openStep("panel", { format: "PANEL" }, () => ({
      answers: { ownRole: "MODERATOR" },
      search: { query: "we", members: [panelist().member] },
    }));
    press("Search");
    await screen.findByRole("list", { name: "Members found" });
    const roles = document.querySelectorAll<HTMLInputElement>(
      "[name=savedRole], [name=ownRole]:checked",
    );
    expect([...roles].map(({ name }) => name)).toEqual(["savedRole", "ownRole"]);
    expect(roles[0]?.value).toBe("PANELIST");
  });

  it("shows the added track at once, already picked", async () => {
    await openStep("pitch", {}, () => ({
      addedTopic: { id: "top_1", name: "Ktor plugins", isCustom: true },
      answers: { topicIds: ["top_1"] },
    }));
    press("Add track");
    const chip = await screen.findByRole<HTMLInputElement>("checkbox", { name: "Ktor plugins" });
    expect(chip.checked).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(chip));
  });

  it("sends once however often a button is pressed", async () => {
    let sent = 0;
    await openStep("pitch", {}, () => {
      sent += 1;
      return new Promise((done) => setTimeout(() => done({ saved: true }), 50));
    });
    press("Save draft");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save draft" }).ariaDisabled).toBe("true"),
    );
    press("Save draft");
    press("Continue");
    await screen.findByText("Draft saved");
    expect(sent).toBe(1);
  });

  it("explains how it works", async () => {
    await openStep("pitch");
    const panel = screen.getByRole("region", { name: "How it works" });
    expect(within(panel).getAllByRole("listitem")).toHaveLength(4);
  });
});

function open(element: React.ReactNode) {
  const Stub = createRoutesStub([{ path: "/", Component: () => element }]);
  render(<Stub />);
}

describe("My talks", () => {
  it("opens drafts and shows where the other talks are", () => {
    const talks = [
      talk({ id: "d1", title: "Draft one" }),
      talk({ id: "d2" }),
      talk({ id: "s1", title: "Sent", status: { type: "SUBMITTED", at: "2027-01-11T22:30:00Z" } }),
      talk({
        id: "a1",
        title: "In",
        status: { type: "ACCEPTED", submittedAt: "2027-01-05T09:00:00Z" },
      }),
    ];
    open(<MyTalks viewer={viewer} talks={talks} newTalkId="n1" />);
    const link = (name: RegExp) => screen.getByRole("link", { name }).getAttribute("href");
    expect(link(/^Continue\s*Draft one$/)).toBe("/speak/pitch?talk=d1");
    expect(link(/^Continue\s*Untitled talk$/)).toBe("/speak/pitch?talk=d2");
    expect(link(/^Start a new talk$/)).toBe("/speak/pitch?talk=n1");
    expect(link(/^Back to\s*Call for Speakers$/)).toBe("/speak");
    const sent = within(screen.getByRole("region", { name: "Submitted" }));
    // Nairobi is three hours ahead, so it's already the next day there.
    expect(sent.getByText(/Sent 12 Jan 2027/)).toBeDefined();
    expect(
      within(screen.getByRole("region", { name: "Decided" })).getByText("Accepted"),
    ).toBeDefined();
  });

  it("offers another try when the talks can't be loaded", () => {
    open(<MyTalks viewer={viewer} talks={null} newTalkId="" />);
    expect(screen.getByRole("heading", { name: "Couldn’t load your talks" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Try again" })).toBeDefined();
    expect(screen.queryByRole("link", { name: "Start a new talk" })).toBeNull();
  });

  it.each<[string, Partial<Talk>, string, string | RegExp]>([
    ["a sent talk", { status: sent }, "Blind review", /without seeing your name/],
    [
      "a panel that waits for its speakers",
      { status: sent, format: "PANEL", panelists: [panelist(), panelist({ status: "ACCEPTED" })] },
      "Speakers accept",
      "It goes to review once 1 invited speaker has accepted.",
    ],
    [
      "an accepted talk",
      { status: { type: "ACCEPTED", submittedAt: sent.at } },
      "On stage",
      /^You’re in/,
    ],
  ])("shows where %s is and what's next", (_, changes, stage, note) => {
    open(<MyTalks viewer={viewer} talks={[talk(changes)]} newTalkId="n1" />);
    expect(document.querySelector("[aria-current=step]")?.textContent).toBe(stage);
    expect(screen.getByText(note)).toBeDefined();
  });

  it("invites people without talks to start one", () => {
    open(<MyTalks viewer={viewer} talks={[]} newTalkId="n1" />);
    expect(screen.getByRole("heading", { name: "No talks yet" })).toBeDefined();
  });
});

it("thanks the speaker and leads to their talks", () => {
  open(<TalkSubmitted viewer={viewer} talk={talk({ title: "Ktor in anger", status: sent })} />);
  expect(screen.getByText(/^Thanks, Zawadi\./)).toBeDefined();
  expect(screen.getByRole("heading", { name: "Ktor in anger" })).toBeDefined();
  expect(screen.getByRole("link", { name: "View my talks" }).getAttribute("href")).toBe(
    "/speak/talks",
  );
});

describe("Call for Speakers page", () => {
  it("invites everyone to speak and explains how it works", () => {
    open(<SpeakPitch />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Got a code story? Share it." }),
    ).toBeDefined();
    const steps = within(screen.getByRole("region", { name: "How it works" }));
    expect(steps.getAllByRole("listitem")).toHaveLength(4);
    for (const length of ["15 min", "35 min", "60 min", "45 min"]) {
      expect(screen.getByText(length)).toBeDefined();
    }
    const button = screen.getByRole("link", { name: "Submit a talk" });
    expect(button.getAttribute("href")).toBe("/speak/pitch");
  });
});
