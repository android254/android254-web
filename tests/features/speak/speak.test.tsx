import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createRoutesStub, RouterContextProvider } from "react-router";
import { configContext } from "~/core/config.server";
import { SpeakPitch } from "~/features/speak/speak-pitch";
import TalkFormRoute, { loader } from "~/routes/talk-form";

afterEach(cleanup);

async function openStep(path: string) {
  const Stub = createRoutesStub([
    {
      path: "/speak/:step",
      Component: TalkFormRoute,
      loader: () => ({ playStoreUrl: null }),
    },
  ]);
  render(<Stub initialEntries={[path]} />);
  await screen.findByRole("heading", { level: 1 });
}

const title = (name: string) => screen.findByRole("heading", { level: 1, name });

describe("talk form", () => {
  it.each([
    ["/speak/pitch", "Got a code story? Share it.", "Step 1 of 4 · The pitch", 0.25],
    ["/speak/content", "What will people learn?", "Step 2 of 4 · Content", 0.5],
    ["/speak/experience", "Your speaking experience", "Step 3 of 4 · Experience", 0.75],
    ["/speak/materials", "Add your materials", "Step 4 of 4 · Materials", 1],
  ])("%s shows its title and progress", async (path, heading, progress, position) => {
    await openStep(path);
    expect(await title(heading)).toBeDefined();
    const bar = screen.getByRole<HTMLProgressElement>("progressbar", { name: progress });
    expect(bar.position).toBe(position);
  });

  it("goes forward and back, and starts each step at its title", async () => {
    await openStep("/speak/pitch");
    expect(screen.queryByRole("link", { name: "Back" })).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Continue" }));
    expect(await title("What will people learn?")).toBe(document.activeElement);
    fireEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(await title("Got a code story? Share it.")).toBe(document.activeElement);
  });

  it("has nothing after the last step", async () => {
    await openStep("/speak/materials");
    expect(screen.queryByRole("link", { name: "Continue" })).toBeNull();
  });

  it("says the call is open on the first step only", async () => {
    await openStep("/speak/pitch");
    expect(screen.getByText("Open all year")).toBeDefined();
    fireEvent.click(screen.getByRole("link", { name: "Continue" }));
    await title("What will people learn?");
    expect(screen.queryByText("Open all year")).toBeNull();
  });

  it("explains how it works", async () => {
    await openStep("/speak/pitch");
    const panel = screen.getByRole("region", { name: "How it works" });
    const stages = within(panel).getAllByRole("listitem");
    expect(stages).toHaveLength(4);
    expect(within(panel).getByText("Pitch your talk")).toBeDefined();
  });

  async function openSignedOut(step: string) {
    const context = new RouterContextProvider();
    context.set(configContext, { supabase: null, playStoreUrl: null });
    const url = new URL(`https://site.test/speak/${step}`);
    const request = new Request(url);
    type Args = Parameters<typeof loader>[0];
    return loader({ request, url, pattern: "/speak/:step", context, params: { step } } as Args);
  }

  it("sends signed-out visitors to sign in, then back to the step", async () => {
    const response = (await openSignedOut("content")) as Response;
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/sign-in?returnTo=%2Fspeak%2Fcontent");
  });

  it("has no page for a step that doesn't exist", async () => {
    await expect(openSignedOut("nope")).rejects.toMatchObject({ init: { status: 404 } });
  });
});

describe("Call for Speakers page", () => {
  function openPitch(canSubmit: boolean) {
    const Stub = createRoutesStub([
      { path: "/", Component: () => <SpeakPitch canSubmit={canSubmit} /> },
    ]);
    render(<Stub />);
  }

  it("invites everyone to speak and explains how it works", () => {
    openPitch(true);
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

  it("doesn't open the form until talks can be sent", () => {
    openPitch(false);
    expect(screen.queryByRole("link", { name: "Submit a talk" })).toBeNull();
    expect(screen.getByText("Submissions open soon")).toBeDefined();
  });
});
