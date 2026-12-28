import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { legalDetails } from "~/features/legal/details";
import { SponsorPitch } from "~/features/sponsor/sponsor-pitch";
import Sponsor from "~/routes/sponsor";

afterEach(cleanup);

function renderPage(Component: () => ReactNode) {
  const Stub = createRoutesStub([{ path: "/sponsor", Component }]);
  render(<Stub initialEntries={["/sponsor"]} />);
}

describe("Sponsor pitch", () => {
  it("says what sponsors pay for", () => {
    renderPage(Sponsor);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Meet East Africa’s Android developers",
    );
    expect(screen.getByText(/venues, food and travel so every meetup stays free/)).toBeTruthy();
  });

  it("opens an email until there is a form", () => {
    renderPage(Sponsor);
    const link = screen.getByRole("link", { name: "Become a sponsor" });
    expect(link.getAttribute("href")).toBe(
      `mailto:${legalDetails.contactEmail}?subject=Sponsoring%20Android254`,
    );
  });

  it("has no email link without an address", () => {
    renderPage(() => <SponsorPitch contactEmail={null} />);
    expect(screen.queryByRole("link", { name: "Become a sponsor" })).toBeNull();
  });

  it("marks the benefits we can't offer yet", () => {
    renderPage(Sponsor);
    const section = screen.getByRole("region", { name: "Four ways sponsors benefit" });
    const benefits = within(section)
      .getAllByRole("listitem")
      .map((item) => [
        within(item).getByRole("heading", { level: 3 }).textContent,
        within(item).queryByText("Coming later") !== null,
      ]);
    expect(benefits).toEqual([
      ["Visibility", false],
      ["Talent", false],
      ["Engagement", true],
      ["Insights", true],
    ]);
  });

  it("promises members' privacy", () => {
    renderPage(Sponsor);
    expect(screen.getByText("Our privacy promise")).toBeTruthy();
    expect(screen.getByText(/never get member names, emails or contact lists/)).toBeTruthy();
  });
});
