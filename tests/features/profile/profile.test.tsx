import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRoutesStub, useLoaderData } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { EditProfile } from "~/features/profile/edit-profile";
import { EditTopics } from "~/features/profile/edit-topics";
import { answersOf, readVisibility } from "~/features/profile/profile-answers";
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

  it("has a badge for being open to work, beside the ones from the API", () => {
    const badges = () => screen.getByRole("list", { name: "Badges" }).textContent;
    show();
    expect(badges()).toBe("Mentor");
    cleanup();
    show({ openToWork: true });
    expect(badges()).toBe("MentorOpen to work");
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

describe("How others see you", () => {
  // The page with a server behind it that holds each save until the test lets it finish.
  function openWithServer(fails = false) {
    let saved = profile;
    const saves: { sent: string[]; finish: () => void }[] = [];
    const Stub = createRoutesStub([
      {
        id: "profile",
        path: "/profile",
        loader: () => saved,
        HydrateFallback: () => null,
        Component: () => {
          const current = useLoaderData<Profile>();
          return <ProfilePage profile={current} topics={[]} talks={[]} signOut={null} />;
        },
        action: async ({ request }) => {
          const form = await request.formData();
          await new Promise<void>((finish) => saves.push({ sent: [...form.keys()], finish }));
          if (fails) return { problem: "failed" };
          saved = { ...saved, ...readVisibility(form) };
          return { saved: true };
        },
      },
    ]);
    render(<Stub initialEntries={["/profile"]} />);
    return saves;
  }
  const work = /^Open to work/;

  it("saves a switch as soon as it's flipped", async () => {
    const saves = openWithServer();
    const input = await screen.findByRole<HTMLInputElement>("switch", { name: work });
    expect(input.checked).toBe(false);
    fireEvent.click(input);
    expect(input.checked).toBe(true);
    expect(screen.getByText("Saving…")).toBeTruthy();
    await waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0]?.sent).toEqual(["showInNetwork", "openToWork", "acceptsMentees"]);
    saves[0]?.finish();
    expect(await screen.findByText("Saved")).toBeTruthy();
    expect(input.checked).toBe(true);
  });

  it("saves quick flips one after the other, without losing any", async () => {
    const saves = openWithServer();
    const input = await screen.findByRole<HTMLInputElement>("switch", { name: work });
    fireEvent.click(input);
    fireEvent.click(screen.getByRole("switch", { name: /^Mentor/ }));
    await waitFor(() => expect(saves).toHaveLength(1));
    saves[0]?.finish();
    await waitFor(() => expect(saves).toHaveLength(2));
    expect(saves[1]?.sent).toEqual(["showInNetwork", "openToWork"]);
    saves[1]?.finish();
    expect(await screen.findByText("Saved")).toBeTruthy();
    expect(input.checked).toBe(true);
  });

  it("goes back and says so when it can't be saved", async () => {
    const saves = openWithServer(true);
    const input = await screen.findByRole<HTMLInputElement>("switch", { name: work });
    fireEvent.click(input);
    await waitFor(() => expect(saves).toHaveLength(1));
    saves[0]?.finish();
    expect(await screen.findByText("Couldn’t save your changes")).toBeTruthy();
    expect(input.checked).toBe(false);
  });
});

describe("Edit profile", () => {
  it("can be saved only while something is different", () => {
    open(<EditProfile answers={answersOf(profile)} />);
    const save = screen.getByRole<HTMLButtonElement>("button", { name: "Save changes" });
    const location = screen.getByRole("textbox", { name: "Location" });
    expect(save.disabled).toBe(true);
    fireEvent.change(location, { target: { value: "Mombasa" } });
    expect(save.disabled).toBe(false);
    fireEvent.change(location, { target: { value: "Nairobi" } });
    expect(save.disabled).toBe(true);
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
    const save = screen.getByRole<HTMLButtonElement>("button", { name: "Save topics" });
    expect(save.disabled).toBe(false);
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
