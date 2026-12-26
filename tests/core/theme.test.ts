import { describe, expect, it } from "vitest";
import { oppositeTheme, parseTheme, themeCookie } from "~/core/theme";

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
