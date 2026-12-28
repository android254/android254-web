import { describe, expect, it } from "vitest";
import { readReturnPath, returnPathCookie, safeReturnPath } from "~/core/return-path";

describe("return path", () => {
  it.each(["/", "/speak", "/speak?step=2#title", "/authors"])("keeps %s", (path) => {
    expect(safeReturnPath(path)).toBe(path);
  });

  it.each([
    "https://other.site/speak",
    "//other.site",
    "/\\other.site",
    "/\t/other.site",
    "/.//other.site",
    "/speak/..//other.site",
    "javascript:alert(1)",
    "speak",
    "/auth/callback",
    "/auth",
    "",
    null,
  ])("sends %j to the home page", (path) => {
    expect(safeReturnPath(path)).toBe("/");
  });

  it("reads back the page it saved", () => {
    const [saved] = returnPathCookie("/speak?a=1;b=2", true).split("; ");
    expect(readReturnPath(`theme=dark; ${saved}`)).toBe("/speak?a=1;b=2");
  });

  it("ignores a missing, broken or changed cookie", () => {
    expect(readReturnPath(null)).toBe("/");
    expect(readReturnPath("return_to=%E0%A4%A")).toBe("/");
    expect(readReturnPath("return_to=https%3A%2F%2Fother.site")).toBe("/");
  });
});
