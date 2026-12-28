import { cleanup, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import type { Viewer } from "~/core/viewer";
import { Shell } from "~/shell/shell";

afterEach(cleanup);

function renderShell(playStoreUrl: string | null, viewer: Viewer | null = null) {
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
    renderShell(null, { name: "Zawadi Otieno" });
    expect(screen.queryByText("Sign in")).toBeNull();
    expect(screen.getByRole("button", { name: "Signed in as Zawadi" })).toBeTruthy();
  });

  it("signs out from both menus and comes back to the same page", () => {
    renderShell(null, { name: "Zawadi Otieno" });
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
});
