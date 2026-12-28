import { cleanup, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { OrganisersAndPartners } from "~/features/about/organisers-and-partners";
import type { Organiser, Partner } from "~/features/about/people";

afterEach(cleanup);

function organisers(count: number): Organiser[] {
  return Array.from({ length: count }, (_, index) => ({
    name: `Organiser ${index + 1}`,
    role: "Workshops",
    photoUrl: null,
  }));
}

function renderSection(people: Organiser[], partners: Partner[] = []) {
  const Stub = createRoutesStub([
    {
      path: "/",
      Component: () => <OrganisersAndPartners organisers={people} partners={partners} />,
    },
  ]);
  render(<Stub />);
}

describe("Organisers and partners", () => {
  it("shows nothing until someone has agreed to be listed", () => {
    renderSection([]);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("lists each organiser with their role", () => {
    renderSection(organisers(2));
    const list = screen.getByRole("list", { name: "Organisers" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(list).getByText("Organiser 1")).toBeTruthy();
    expect(within(list).getAllByText("Workshops")).toHaveLength(2);
  });

  it("reads a moving list once and can be focused to pause it", () => {
    renderSection(organisers(8));
    const group = screen.getByRole("group", { name: "Organisers" });
    expect(within(group).getAllByRole("listitem")).toHaveLength(8);
    group.focus();
    expect(document.activeElement).toBe(group);
  });

  it("names partners by their logos, and leaves them out when there are none", () => {
    renderSection(organisers(1), [{ name: "Example Labs", logoUrl: "/partners/example.svg" }]);
    expect(screen.getByRole("img", { name: "Example Labs" })).toBeTruthy();
    cleanup();
    renderSection(organisers(1));
    expect(screen.queryByText(/^Partners/)).toBeNull();
  });

  it("links to the sponsor page", () => {
    renderSection(organisers(1));
    const link = screen.getByRole("link", { name: "Become a sponsor" });
    expect(link.getAttribute("href")).toBe("/sponsor");
  });
});
