import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import type { Viewer } from "~/core/viewer";
import { Shell } from "~/shell/shell";

afterEach(cleanup);

const zawadi: Viewer = {
  name: "Zawadi Otieno",
  photoUrl: null,
  unreadCount: 0,
  isOrganiser: false,
};

function renderShell(
  playStoreUrl: string | null,
  viewer: Viewer | null = null,
  standalone = false,
) {
  const Stub = createRoutesStub([
    {
      path: "*",
      Component: () => (
        <Shell
          viewer={viewer}
          playStoreUrl={playStoreUrl}
          year={2027}
          theme="system"
          onThemeChange={() => {}}
          standalone={standalone}
        >
          <h1>Page</h1>
        </Shell>
      ),
    },
  ]);
  render(<Stub initialEntries={["/about?from=menu"]} />);
}

describe("Shell", () => {
  it("puts the skip link first and points it at the content", () => {
    renderShell(null);
    const first = document.querySelector("a, button");
    expect(first?.textContent).toBe("Skip to content");
    expect(first?.getAttribute("href")).toBe(`#${screen.getByRole("main").id}`);
  });

  it("marks the current page in the primary navigation", () => {
    renderShell(null);
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const current = within(nav).getByRole("link", { current: "page" });
    expect(current.textContent).toBe("About");
  });

  it("shows the Android app as coming soon until there is a store link", () => {
    renderShell(null);
    expect(screen.queryAllByRole("link", { name: "Get the Android app" })).toHaveLength(0);
    cleanup();
    renderShell("https://example.com/app");
    const links = screen.getAllByRole("link", { name: "Get the Android app" });
    expect(links.map((link) => link.getAttribute("href"))).toContain("https://example.com/app");
  });

  it("offers sign-in to visitors only", () => {
    renderShell(null);
    expect(screen.getAllByText("Sign in").length).toBeGreaterThan(0);
    expect(screen.queryByText("Sign out")).toBeNull();
    cleanup();
    renderShell(null, zawadi);
    expect(screen.queryByText("Sign in")).toBeNull();
    expect(screen.getByRole("button", { name: "Signed in as Zawadi" })).toBeTruthy();
  });

  it("signs out from both menus and comes back to the same page", () => {
    renderShell(null, zawadi);
    const forms = screen
      .getAllByText("Sign out")
      .map((button) => button.closest("form") as HTMLFormElement);
    expect(forms).toHaveLength(2);
    for (const form of forms) {
      expect(form.method).toBe("post");
      expect(form.getAttribute("action")).toBe("/auth/sign-out");
      expect(new FormData(form).get("returnTo")).toBe("/about?from=menu");
    }
  });

  it("remembers the current page when someone signs in", () => {
    renderShell(null);
    const links = screen.getAllByText("Sign in").map((text) => text.closest("a"));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      const target = new URL(link?.getAttribute("href") ?? "", "https://site.test");
      expect(target.pathname).toBe("/sign-in");
      expect(target.searchParams.get("returnTo")).toBe("/about?from=menu");
    }
  });

  it("shows only the page when it stands alone", () => {
    renderShell(null, null, true);
    expect(screen.getByRole("main").textContent).toBe("Page");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("links to the meetups for organisers only", () => {
    renderShell(null, zawadi);
    expect(screen.queryByText("Your meetups")).toBeNull();
    cleanup();
    renderShell(null, { ...zawadi, isOrganiser: true });
    expect(screen.getByText("Your meetups").getAttribute("href")).toBe("/organise");
  });

  it("shows that signing out has started", () => {
    renderShell(null, zawadi);
    for (const button of screen.getAllByText("Sign out")) {
      fireEvent.submit(button.closest("form") as HTMLFormElement);
      expect(button.textContent).toBe("Signing out…");
    }
  });

  it("shows the member's photo over their initials", () => {
    const photoUrl = "https://avatars.githubusercontent.com/u/1?s=96";
    renderShell(null, { ...zawadi, photoUrl });
    expect(screen.getByText("ZO").querySelector("img")?.src).toBe(photoUrl);
  });

  it("has a bell for members, which says how many are unread", () => {
    renderShell(null);
    expect(screen.queryByRole("link", { name: /Notifications/ })).toBeNull();
    cleanup();
    renderShell(null, { ...zawadi, unreadCount: 2 });
    const bell = screen.getByRole("link", { name: "Notifications, 2 unread" });
    expect(bell.getAttribute("href")).toBe("/notifications");
  });
});
