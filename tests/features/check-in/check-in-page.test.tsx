import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CheckInAnswer, Desk } from "~/features/check-in/check-in";
import { CheckInPage } from "~/features/check-in/check-in-page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "vibrate");
});

const zawadi = { name: "Zawadi Otieno", photoUrl: null, entry: "Speaker", time: "9:41 AM" };
const desk = (changes: Partial<Desk> = {}): Desk => ({
  checkedIn: 0,
  recent: [],
  undoKey: "u1",
  ...changes,
});
const checkedIn: CheckInAnswer = {
  outcome: { type: "checkedIn", ...zawadi },
  desk: desk({ checkedIn: 1, recent: [zawadi] }),
};

function open(answers: CheckInAnswer[] = [], loaded = desk(), closed: string | null = null) {
  const sent: Record<string, string>[] = [];
  const buzzes: unknown[] = [];
  Object.defineProperty(navigator, "vibrate", {
    configurable: true,
    value: (pattern: unknown) => buzzes.push(pattern),
  });
  const meetup = { id: "evt", title: "Compose night", goingCount: 4 };
  const Stub = createRoutesStub([
    {
      path: "/organise/evt/check-in",
      action: async ({ request }) => {
        sent.push(Object.fromEntries(await request.formData()) as Record<string, string>);
        return answers[sent.length - 1] ?? {};
      },
      Component: () => <CheckInPage meetup={meetup} closed={closed} desk={loaded} />,
    },
  ]);
  render(<Stub initialEntries={["/organise/evt/check-in"]} />);
  return { sent, buzzes };
}

const button = (name: string) => screen.getByRole("button", { name });
function type(code: string) {
  fireEvent.change(screen.getByLabelText("Ticket code"), { target: { value: code } });
  fireEvent.click(button("Check in"));
}

describe("Checking people in", () => {
  it("shows who a typed code checked in, the new count, and buzzes once", async () => {
    const { sent, buzzes } = open([checkedIn]);
    type("KK7F3Q");
    await screen.findByText("Checked in · 9:41 AM");
    expect(sent).toMatchObject([{ intent: "checkIn", typed: "KK7F3Q" }]);
    expect(screen.getByText(/checked in · 4 going/).textContent).toBe("1 checked in · 4 going");
    expect(screen.getByLabelText<HTMLInputElement>("Ticket code").value).toBe("");
    expect(buzzes).toEqual([400]);
    fireEvent.click(button("Next person"));
    expect(screen.queryByText("Checked in · 9:41 AM")).toBeNull();
  });

  it("asks for a closer look with two short buzzes", async () => {
    const { buzzes } = open([{ outcome: { type: "notOnList" } }]);
    type("KK7F3Q");
    await screen.findByText("Not on the RSVP list");
    expect(buzzes).toEqual([[150, 120, 150]]);
  });

  it("sends the same key again after losing the connection, and a new one for the next", async () => {
    const { sent } = open([{ problem: "failed" }, checkedIn, checkedIn]);
    type("KK7F3Q");
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await screen.findByText("Checked in · 9:41 AM");
    type("AB12CD");
    await waitFor(() => expect(sent).toHaveLength(3));
    expect(sent[1]).toEqual(sent[0]);
    expect(sent[2]?.key).not.toBe(sent[0]?.key);
  });

  it("names the person before undoing", async () => {
    const undone: CheckInAnswer = { outcome: { type: "undone", name: zawadi.name }, desk: desk() };
    const { sent } = open([undone], desk({ checkedIn: 1, recent: [zawadi] }));
    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(within(dialog).getByText("Undo Zawadi Otieno’s check-in?")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Undo check-in", hidden: true }));
    await screen.findByText("Check-in undone");
    expect(sent).toEqual([{ intent: "undo", key: "u1" }]);
    expect(screen.getByText("Nobody yet.")).toBeTruthy();
  });

  it("explains when the camera isn't allowed, and still takes codes", async () => {
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: () => Promise.reject(new DOMException("No", "NotAllowedError")),
      },
    });
    open();
    fireEvent.click(button("Start camera"));
    await screen.findByText("Camera access is off");
    expect(button("Try the camera again")).toBeTruthy();
    expect(screen.getByLabelText("Ticket code")).toBeTruthy();
  });

  it("only shows who came once it's closed", () => {
    open([], desk({ checkedIn: 1, recent: [zawadi] }), "This meetup is over.");
    expect(screen.getByText("This meetup is over.")).toBeTruthy();
    expect(screen.getByText("Zawadi Otieno")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
