import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { EditTopics } from "~/features/profile/edit-topics";
import { ProfilePage } from "~/features/profile/profile-page";
import type { Profile } from "~/features/profile/profile";
import { talk } from "../speak/talk-api";
import { profile, topics } from "./profile-data";

// jsdom doesn't open dialogs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

function open(element: React.ReactNode) {
  const Stub = createRoutesStub([
    { path: "/here", Component: () => element },
    { path: "/profile", Component: () => <h1>Left</h1> },
  ]);
  render(<Stub initialEntries={["/here"]} />);
}

const show = (
  changes: Partial<Profile> = {},
  talks: Parameters<typeof ProfilePage>[0]["talks"] = [],
) =>
  open(
    <ProfilePage
      profile={{ ...profile, ...changes }}
      topics={topics}
      talks={talks}
      signOut={<button>Sign out</button>}
    />,
  );

describe("Your profile", () => {
  it("shows who someone is, and their topics with their own", () => {
    show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Zawadi Ochieng");
    expect(screen.getByText("Android engineer · Nairobi")).toBeTruthy();
    expect(screen.getByText("Jetpack Compose")).toBeTruthy();
    expect(screen.getByText("Ktor plugins")).toBeTruthy();
    expect(screen.queryByText("Room & SQLDelight")).toBeNull();
  });

  it("says which settings are on", () => {
    show();
    const row = (title: string) => screen.getByText(title).closest("li")?.textContent;
    expect(row("Show me in the developer network")).toMatch(/On$/);
    expect(row("Open to work")).toMatch(/Off$/);
  });

  it("leaves out a link that isn't a web address", () => {
    show({ links: [{ type: "OTHER", url: "javascript:alert(1)" }] });
    expect(screen.queryByRole("list", { name: "Links" })).toBeNull();
  });

  it("shows the latest talks, or that there are none, or that they didn't load", () => {
    show({}, [talk({ title: "Ktor in anger" })]);
    expect(screen.getByRole("link", { name: "Ktor in anger" })).toBeTruthy();
    cleanup();
    show();
    expect(screen.getByText(/No talks yet/)).toBeTruthy();
    cleanup();
    show({}, null);
    expect(screen.getByText(/Couldn’t load your talks/)).toBeTruthy();
  });
});

describe("Your topics", () => {
  const add = (name: string) => {
    fireEvent.change(screen.getByRole("textbox"), { target: { value: name } });
    fireEvent.click(screen.getByRole("button", { name: "Add topic" }));
  };
  const chip = (name: string) => screen.getByRole<HTMLInputElement>("checkbox", { name });

  it("adds someone's own topic, already ticked", () => {
    open(<EditTopics topics={topics} picked={[]} />);
    add("Wear tiles");
    const own = screen.getByRole("group", { name: "Your own" });
    expect(within(own).getByRole<HTMLInputElement>("checkbox").checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("");
  });

  it("ticks a topic that's already listed", () => {
    open(<EditTopics topics={topics} picked={["top_kmp"]} />);
    expect(chip("Jetpack Compose").checked).toBe(false);
    add("jetpack compose");
    expect(chip("Jetpack Compose").checked).toBe(true);
  });

  it("asks before leaving with changes", async () => {
    open(<EditTopics topics={topics} picked={[]} />);
    fireEvent.click(chip("Jetpack Compose"));
    fireEvent.click(screen.getByRole("link", { name: "Cancel" }));
    fireEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
    expect(chip("Jetpack Compose").checked).toBe(true);
    fireEvent.click(screen.getByRole("link", { name: "Cancel" }));
    fireEvent.click(await screen.findByRole("button", { name: "Discard" }));
    await waitFor(() => expect(screen.getByRole("heading").textContent).toBe("Left"));
  });

  it("leaves straight away when nothing changed", async () => {
    open(<EditTopics topics={topics} picked={[]} />);
    fireEvent.click(screen.getByRole("link", { name: "Cancel" }));
    expect(await screen.findByRole("heading", { name: "Left" })).toBeTruthy();
  });
});
