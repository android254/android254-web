import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { AgendaPage } from "~/features/organise/agenda-page";
import { answersOfSession } from "~/features/organise/agenda-answers";
import { SessionFormPage } from "~/features/organise/session-form";
import { TimesPage, type PreviewResult } from "~/features/organise/times-page";
import { agenda, item, session } from "./organise-data";

// jsdom doesn't have it.
beforeAll(() => {
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

const sent: FormData[] = [];
function open(page: ReactNode, answer: (form: FormData) => unknown = () => null) {
  sent.length = 0;
  const Stub = createRoutesStub([
    {
      path: "*",
      Component: () => page,
      action: async ({ request }) => {
        const form = await request.formData();
        sent.push(form);
        return answer(form);
      },
    },
    {
      path: "/organise/speakers",
      loader: () => ({
        query: "Otieno",
        members: [{ id: "otieno", name: "Otieno Were", headline: "Engineer", photoUrl: null }],
      }),
    },
  ]);
  render(<Stub />);
}

const link = (name: string | RegExp) => screen.queryByRole("link", { name });
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("The agenda", () => {
  it("moves an item past its neighbour, and holds the ends", async () => {
    open(<AgendaPage agenda={agenda()} />);
    expect(button("Move Ktor in anger up").getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(button("Move Ktor in anger up"));
    fireEvent.click(button("Move Ktor in anger down"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]?.get("other")).toBe("tea");
  });

  it("can only be read by someone who isn't its organiser, or once it's over", () => {
    for (const changes of [{ canRun: false }, { isOpen: false }]) {
      open(<AgendaPage agenda={agenda(changes)} />);
      expect(screen.getByText("Ktor in anger")).toBeTruthy();
      expect(link("Add a session")).toBeNull();
      expect(link(/^Edit/)).toBeNull();
      cleanup();
    }
  });

  it("offers to start what's planned for now, before what's next", () => {
    const items = [
      item({ live: "planned", canStart: true }),
      item({ id: "tea", title: "Tea break", isNext: true, canStart: true }),
    ];
    open(<AgendaPage agenda={agenda({ items, isRunning: true })} />);
    expect(link("Start now")?.getAttribute("href")).toBe("/organise/evt/agenda/ktor/start");
    expect(screen.getAllByText("Planned for now").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Go back to the planned times" })).toBeNull();
  });

  it("offers the next one once something was started", () => {
    const items = [
      item({ live: "started" }),
      item({ id: "tea", title: "Tea break", isNext: true, canStart: true }),
    ];
    open(<AgendaPage agenda={agenda({ items, isRunning: true, isPicked: true })} />);
    expect(link("Start the next one")?.getAttribute("href")).toBe("/organise/evt/agenda/tea/start");
    expect(screen.getByText("Live now")).toBeTruthy();
    expect(button("Go back to the planned times")).toBeTruthy();
  });
});

describe("A session's form", () => {
  const page = (
    <SessionFormPage
      meetup={{ id: "evt", title: "Compose night" }}
      hours="9:00 AM – 1:00 PM"
      answers={answersOfSession(session())}
      action="/"
      sessionId="ktor"
    />
  );

  it("adds a member, and saves", async () => {
    open(page);
    expect(button("Save changes").hasAttribute("disabled")).toBe(true);
    const field = screen.getByLabelText("Add a speaker");
    fireEvent.change(field, { target: { value: "Otieno" } });
    fireEvent.click(button("Search"));
    fireEvent.click(await screen.findByRole("button", { name: "Add Otieno Were" }));
    fireEvent.click(button("Remove Wanjiru Kamau"));
    expect(button("Save changes").hasAttribute("disabled")).toBe(false);
    fireEvent.click(button("Save changes"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]?.getAll("speaker")).toEqual(["memberId=otieno&label=Otieno+Were"]);
  });
});

describe("Changing times", () => {
  const preview: PreviewResult = {
    preview: {
      changes: [{ id: "tea", title: "Tea break", before: "9:30 AM", after: "9:35 AM" }],
      meetupEnds: "1:05 PM",
    },
  };
  const page = (canMoveStart: boolean) => (
    <TimesPage
      meetup={{ id: "evt", title: "Compose night" }}
      item={{
        title: "Ktor in anger",
        start: "09:00",
        end: "09:30",
        startsAt: session().startsAt,
        endsAt: session().endsAt,
        canMoveStart,
      }}
      isStarting={false}
      action="/times"
      preview={null}
    />
  );
  const time = (name: string) => screen.getByLabelText<HTMLInputElement>(name).value;

  it("shows what moves before it's saved", async () => {
    open(page(true), () => preview);
    fireEvent.click(button("5 min longer"));
    expect(time("Ends (required)")).toBe("09:35");
    expect(await screen.findByText("The meetup will end at 1:05 PM.")).toBeTruthy();
    expect(sent.map((form) => [form.get("intent"), form.get("end")])).toEqual([
      ["preview", "09:35"],
    ]);
  });

  it("keeps the length when the start moves", () => {
    open(page(true), () => preview);
    fireEvent.change(screen.getByLabelText("Starts (required)"), { target: { value: "09:10" } });
    expect(time("Ends (required)")).toBe("09:40");
  });

  it("only changes the end of something that has started", () => {
    open(page(false));
    expect(screen.queryByLabelText("Starts (required)")).toBeNull();
    expect(screen.getByText("It has started, so only the end can change.")).toBeTruthy();
  });
});
