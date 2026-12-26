import { cleanup, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { Shell } from "~/components/shell";

afterEach(cleanup);

function renderShell(playStoreUrl: string | null) {
  const Stub = createRoutesStub([
    {
      path: "*",
      Component: () => (
        <Shell playStoreUrl={playStoreUrl} year={2027} theme="system" onThemeChange={() => {}}>
          <h1>Page</h1>
        </Shell>
      ),
    },
  ]);
  render(<Stub initialEntries={["/about"]} />);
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
});
