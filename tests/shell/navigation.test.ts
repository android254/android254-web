import { describe, expect, it } from "vitest";
import {
  footerGroups,
  legalLinks,
  mainLinks,
  plannedPages,
  primaryLinks,
} from "~/shell/navigation";

describe("navigation", () => {
  it("only links to the community for members, who can open it", () => {
    const labels = (signedIn: boolean) => mainLinks(signedIn).map(({ label }) => label);
    expect(labels(true)).toContain("Community");
    expect(labels(false)).not.toContain("Community");
  });

  it("gives every planned page a link or a sign-in entry", () => {
    const linked = [...primaryLinks, ...legalLinks, ...footerGroups.flatMap((g) => g.links)];
    const paths = new Set([...linked.map((link) => link.to), "/sign-in"]);
    expect(Object.keys(plannedPages).filter((path) => !paths.has(path))).toEqual([]);
  });
});
