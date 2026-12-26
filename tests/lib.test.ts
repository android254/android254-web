import { describe, expect, it } from "vitest";
import { readConfig } from "~/lib/config.server";
import { footerGroups, legalLinks, plannedPages, primaryLinks } from "~/lib/navigation";
import { createSupabase } from "~/lib/supabase.server";
import { oppositeTheme, parseTheme, themeCookie } from "~/lib/theme";

describe("theme", () => {
  it("reads the saved choice from the cookie header", () => {
    expect(parseTheme("a=1; theme=dark; b=2")).toBe("dark");
    expect(parseTheme("theme=light")).toBe("light");
  });

  it("falls back to system for missing or unknown values", () => {
    expect(parseTheme(null)).toBe("system");
    expect(parseTheme("theme=<script>")).toBe("system");
    expect(parseTheme("mytheme=dark")).toBe("system");
  });

  it("round-trips an explicit choice and clears it for system", () => {
    expect(parseTheme(themeCookie("dark"))).toBe("dark");
    expect(themeCookie("system")).toContain("Max-Age=0");
  });

  it("switches away from what is on screen", () => {
    expect(oppositeTheme("system", true)).toBe("light");
    expect(oppositeTheme("system", false)).toBe("dark");
    expect(oppositeTheme("dark", false)).toBe("light");
  });
});

describe("config", () => {
  it("treats empty and missing values as not configured", () => {
    expect(readConfig({ SUPABASE_URL: "http://localhost", PLAY_STORE_URL: " " })).toEqual({
      supabase: null,
      playStoreUrl: null,
    });
  });

  it("creates a Supabase client only when both values are set", () => {
    const request = new Request("http://localhost/");
    const config = readConfig({ SUPABASE_URL: "http://localhost", SUPABASE_PUBLISHABLE_KEY: "k" });
    expect(createSupabase(request, config).client.auth).toBeDefined();
    expect(() => createSupabase(request, readConfig({}))).toThrow(/configured/);
  });
});

describe("navigation", () => {
  it("gives every planned page a link or a sign-in entry", () => {
    const linked = [...primaryLinks, ...legalLinks, ...footerGroups.flatMap((g) => g.links)];
    const paths = new Set([...linked.map((link) => link.to), "/sign-in"]);
    expect(Object.keys(plannedPages).filter((path) => !paths.has(path))).toEqual([]);
  });
});
