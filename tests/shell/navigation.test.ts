import { describe, expect, it } from "vitest";
import {
  footerGroups,
  isCurrent,
  legalLinks,
  mainLinks,
  plannedPages,
  primaryLinks,
  type NavItem,
} from "~/shell/navigation";

describe("navigation", () => {
  it("links members to the community, and visitors to its jobs", () => {
    const labels = (signedIn: boolean) => mainLinks(signedIn).map(({ label }) => label);
    expect(labels(true).slice(0, 2)).toEqual(["Events", "Community"]);
    expect(labels(false).slice(0, 2)).toEqual(["Events", "Jobs"]);
  });

  it("marks the community for its jobs too, but not for an address that only starts the same", () => {
    const community = mainLinks(true)[1] as NavItem;
    const current = ["/members", "/members/m1", "/jobs/j1", "/jobsite", "/"];
    expect(current.filter((path) => isCurrent(community, path))).toEqual(current.slice(0, 3));
  });

  it("gives every planned page a link or a sign-in entry", () => {
    const linked = [...primaryLinks, ...legalLinks, ...footerGroups.flatMap((g) => g.links)];
    const paths = new Set([...linked.map((link) => link.to), "/sign-in"]);
    expect(Object.keys(plannedPages).filter((path) => !paths.has(path))).toEqual([]);
  });
});
