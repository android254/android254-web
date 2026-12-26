import { describe, expect, it } from "vitest";
import { footerGroups, legalLinks, plannedPages, primaryLinks } from "~/shell/navigation";

describe("navigation", () => {
  it("gives every planned page a link or a sign-in entry", () => {
    const linked = [...primaryLinks, ...legalLinks, ...footerGroups.flatMap((g) => g.links)];
    const paths = new Set([...linked.map((link) => link.to), "/sign-in"]);
    expect(Object.keys(plannedPages).filter((path) => !paths.has(path))).toEqual([]);
  });
});
