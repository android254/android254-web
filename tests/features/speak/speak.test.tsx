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

const sent = { type: "SUBMITTED", at: "2027-01-11T21:30:00Z" } as const;
const topics = ["Compose", "Kotlin", "Ktor", "Testing"].map((name) => ({ id: name, name }));

const months = ["2027-01", "2027-02"];

async function openStep(step: string, draft: Partial<Talk> = {}, action?: () => unknown) {
  const Stub = createRoutesStub([
    {
      path: "/speak/:step",
      Component: TalkFormRoute as never,
      loader: () => ({ talk: talk(draft), topics, months }),
      action,
    },
  ]);
  render(<Stub initialEntries={[`/speak/${step}?talk=t1`]} />);
  await screen.findByRole("heading", { level: 1 });
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const field = (name: string | RegExp) => screen.getByRole<HTMLInputElement>("textbox", { name });

const currentStep = () =>
  within(screen.getByRole("navigation", { name: "Steps" }))
    .getAllByRole("listitem")
    .find((it) => it.ariaCurrent === "step")?.textContent;

describe("talk form", () => {
  it.each([
    ["pitch", "Got a code story? Share it.", "The pitch"],
    ["content", "What will people learn?", "Content"],
    ["experience", "Your speaking experience", "Experience"],
    ["materials", "Add your materials", "Materials"],
  ])("%s shows its title and progress", async (step, heading, label) => {
    await openStep(step);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeDefined();
    expect(currentStep()).toContain(label);
  });

  it("fills in a saved draft", async () => {
    await openStep("pitch", { title: "Ktor in anger", format: "WORKSHOP", topicIds: ["Ktor"] });
    expect(field(/Talk title/).value).toBe("Ktor in anger");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: /^Workshop/ }).checked).toBe(true);
    const picked = screen.getAllByRole<HTMLInputElement>("checkbox").filter((it) => it.checked);
    expect(picked.map((it) => it.value)).toEqual(["Ktor"]);
  });

  const monthChoices = () =>
    within(screen.getByRole("radiogroup", { name: "When would you like to speak?" }))
      .getAllByRole<HTMLInputElement>("radio")
      .map((it) => `${it.labels?.[0]?.textContent}${it.checked ? " (picked)" : ""}`);

  it("offers any month first, then the open ones", async () => {
    await openStep("pitch");
    expect(monthChoices()).toEqual(["Any month (picked)", "Jan 2027", "Feb 2027"]);
  });

  it("keeps showing a saved month that isn't open any more", async () => {
    await openStep("pitch", { preferredMonth: "2026-10" });
    expect(monthChoices()).toEqual(["Any month", "Oct 2026 (picked)", "Jan 2027", "Feb 2027"]);
  });

  it("goes back from every step but the first, which leads to My talks", async () => {
    await openStep("pitch");
    expect(screen.getByRole("button", { name: "Save and go to My talks" })).toBeDefined();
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

  it("keeps what was typed when saving fails", async () => {
    await openStep("pitch", {}, () => data({ problem: "save" }, 503));
    fireEvent.change(field(/Talk title/), { target: { value: "My talk" } });
    press("Save draft");
    expect(await screen.findByText("Couldn’t save your talk")).toBeDefined();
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
    expect(currentStep()).toContain("Panel speakers");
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
      return new Promise((done) => setTimeout(() => done(data({ problem: "save" }, 503)), 50));
    });
    press("Save draft");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save draft" }).ariaDisabled).toBe("true"),
    );
    press("Save draft");
    press("Continue");
    await screen.findByText("Couldn’t save your talk");
    expect(sent).toBe(1);
  });

  const stepList = () => within(screen.getByRole("navigation", { name: "Steps" }));
  const doneSteps = () =>
    stepList()
      .getAllByRole("listitem")
      .filter((it) => it.textContent.includes(", done"))
      .map((it) => it.querySelector("button")?.textContent);

  it("lists the steps, with a tick only on finished ones", async () => {
    await openStep("materials", { title: "Ktor", topicIds: ["Ktor"] });
    expect(doneSteps()).toEqual(["The pitch", "Experience"]);
  });

  it("opens any step from the list, with what was typed", async () => {
    let form: FormData | undefined;
    const Stub = createRoutesStub([
      {
        path: "/speak/:step",
        Component: TalkFormRoute as never,
        loader: () => ({ talk: talk(), topics, months }),
        action: async ({ request }) => {
          form = await request.formData();
          return redirect("/speak/materials?talk=t1");
        },
      },
    ]);
    render(<Stub initialEntries={["/speak/pitch?talk=t1"]} />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(field(/Talk title/), { target: { value: "Half" } });
    press("Materials");
    expect(await screen.findByRole("heading", { name: "Add your materials" })).toBeDefined();
    expect([form?.get("intent"), form?.get("title")]).toEqual(["go:materials", "Half"]);
  });

  it.each([
    ["content", {}, "continue"],
    ["panel", { format: "PANEL" }, "search"],
    ["materials", { status: sent }, "save"],
  ] as const)("pressing Enter on %s does what the step is for", async (step, draft, intent) => {
    await openStep(step, draft);
    // Browsers use the first submit button that belongs to the form.
    const { elements } = document.querySelector<HTMLFormElement>("main form, form")!;
    const first = [...elements].find((it) => (it as HTMLButtonElement).type === "submit");
    expect((first as HTMLButtonElement).value).toBe(intent);
  });

  it("edits a sent talk without turning it into a panel", async () => {
    await openStep("pitch", { status: sent });
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Cancel editing" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
    expect(screen.queryByRole("radio", { name: /^Panel/ })).toBeNull();
  });
});

function open(element: React.ReactNode) {
  const Stub = createRoutesStub([{ path: "/", Component: () => element }]);
  render(<Stub />);
}

describe("My talks", () => {
  const now = Date.parse("2027-01-24T08:00:00Z");

  it.each([
    ["once it's been given", "2027-01-24T07:00:00Z", "/speak/feedback/ses"],
    ["not before", "2027-01-24T09:00:00Z", undefined],
  ])("links to a talk's feedback: %s", (_, startsAt, href) => {
    const slot = { sessionId: "ses", startsAt };
    show([talk({ status: { type: "ACCEPTED", submittedAt: sent.at, slot } })]);
    expect(screen.queryByRole("link", { name: "See feedback" })?.getAttribute("href")).toBe(href);
  });

  const show = (talks: Talk[] | null, openId: string | null = null) =>
    open(<MyTalks talks={talks} topics={topics} newTalkId="n1" openId={openId} now={now} />);
  const draft = talk({ id: "d1", title: "Draft one", topicIds: ["Ktor"], level: "ADVANCED" });
  const submitted = talk({
    id: "s1",
    title: "Ktor in anger",
    status: sent,
    abstract: "All about timeouts.",
    outline: "Retries\nBackoff",
    materialLinks: ["", "https://github.com/zawadi/demo"],
  });

  it("says how many people saved a talk's session, once someone has", () => {
    const slot = { sessionId: "ses", startsAt: "2027-01-24T09:00:00Z" };
    const accepted = talk({ status: { type: "ACCEPTED", submittedAt: sent.at, slot } });
    const page = (count: number) =>
      open(
        <MyTalks
          talks={[accepted]}
          topics={topics}
          saveCounts={{ ses: count }}
          newTalkId="n1"
          openId={null}
          now={now}
        />,
      );
    page(12);
    expect(screen.getByText("12 people saved your session")).toBeTruthy();
    cleanup();
    page(0);
    expect(screen.queryByText(/saved your session/)).toBeNull();
  });

  it("lists every talk with its state, and opens the first", () => {
    show([draft, submitted, talk({ id: "d2" })]);
    const links = screen
      .getAllByRole("link")
      .map((it) => [it.textContent, it.getAttribute("href")]);
    expect(links).toContainEqual(["Draft oneDraft · Full session", "/speak/talks?talk=d1"]);
    expect(links).toContainEqual(["Ktor in angerIn review · Full session", "/speak/talks?talk=s1"]);
    expect(links).toContainEqual(["Untitled talkDraft · Full session", "/speak/talks?talk=d2"]);
    expect(links).toContainEqual(["New talk", "/speak/pitch?talk=n1"]);
    expect(links).toContainEqual(["Back to Call for Speakers", "/speak"]);
    expect(links).toContainEqual(["Continue your draft", "/speak/content?talk=d1"]);
    const tags = within(screen.getByRole("list", { name: "Tracks and level" }));
    expect(tags.getAllByRole("listitem").map((it) => it.textContent)).toEqual(["Ktor", "Advanced"]);
  });

  it("opens the talk in the address, with what was sent", () => {
    show([draft, submitted], "s1");
    expect(screen.getByRole("heading", { level: 2, name: "Ktor in anger" })).toBeDefined();
    expect(screen.getByText("All about timeouts.")).toBeDefined();
    expect(screen.getByText("Backoff")).toBeDefined();
    expect(screen.getByRole("link", { name: /^Demo repo/ }).getAttribute("href")).toBe(
      "https://github.com/zawadi/demo",
    );
    expect(screen.queryByRole("link", { name: /^Slide deck/ })).toBeNull();
    // Nairobi is three hours ahead, so it's already the next day there.
    expect(screen.getByText("12 Jan 2027")).toBeDefined();
    expect(screen.queryByRole("link", { name: "Continue your draft" })).toBeNull();
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe(
      "/speak/pitch?talk=s1",
    );
  });

  it("says when a sent talk was edited", () => {
    show([talk({ status: { ...sent, editedAt: "2027-01-13T09:00:00Z" } })]);
    expect(screen.getByText("12 Jan 2027, edited 13 Jan 2027")).toBeDefined();
  });

  it("asks before deleting, and never offers it for an accepted talk", () => {
    show([submitted]);
    const question = within(document.querySelector<HTMLElement>("[popover]")!);
    expect(question.getByText("Delete this talk?")).toBeDefined();
    expect(question.getByRole("button", { name: "Delete talk", hidden: true })).toBeDefined();
    cleanup();
    show([talk({ status: { type: "ACCEPTED", submittedAt: sent.at } })]);
    expect(document.querySelector("[popover]")).toBeNull();
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });

  it.each<[string, Partial<Talk>, string, string]>([
    ["a sent talk", { status: sent }, "Blind review", "In review"],
    [
      "a panel that waits for its speakers",
      {
        status: sent,
        format: "PANEL",
        panelists: [panelist(), panelist({ status: "ACCEPTED" }, "Otieno")],
      },
      "Speakers accept",
      "Waiting for speakers",
    ],
    [
      "an accepted talk",
      { status: { type: "ACCEPTED", submittedAt: sent.at } },
      "On stage",
      "Accepted",
    ],
  ])("shows where %s is", (_, changes, stage, state) => {
    show([talk(changes)]);
    const progress = within(screen.getByRole("region", { name: "Progress" }));
    const current = progress.getAllByRole("listitem").find((it) => it.ariaCurrent === "step");
    expect(current?.textContent).toMatch(new RegExp(`^${stage}`));
    expect(screen.getAllByText(new RegExp(`^${state} ·`)).length).toBeGreaterThan(0);
  });

  it("explains a talk that wasn't selected", () => {
    show([talk({ status: { type: "DECLINED", submittedAt: sent.at } })]);
    expect(screen.getByText(/^Not this time/)).toBeDefined();
    expect(screen.queryByRole("region", { name: "Progress" })).toBeNull();
  });

  it("invites people without talks to start one", () => {
    show([]);
    expect(screen.getByRole("heading", { name: "No talks yet" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Start a new talk" })).toBeDefined();
  });

  it("offers another try when the talks can't be loaded", () => {
    show(null);
    expect(screen.getByRole("heading", { name: "Couldn’t load your talks" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Try again" })).toBeDefined();
  });
});

it("thanks the speaker and leads to their talk", () => {
  open(<TalkSubmitted firstName="Zawadi" talk={talk({ title: "Ktor in anger", status: sent })} />);
  expect(screen.getByText(/^Thanks, Zawadi\./)).toBeDefined();
  expect(screen.getByRole("heading", { name: "Ktor in anger" })).toBeDefined();
  expect(screen.getByRole("link", { name: "View my talks" }).getAttribute("href")).toBe(
    "/speak/talks?talk=t1",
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
