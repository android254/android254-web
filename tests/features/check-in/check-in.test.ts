import { describe, expect, it } from "vitest";
import { createCodeWatcher, readTypedCode } from "~/features/check-in/check-in";

describe("A typed code", () => {
  it.each([
    ["kk7f3q", "KK7F3Q"],
    [" kk7 f3q ", "KK7F3Q"],
    ["KK7-F3Q", "KK7F3Q"],
    ["KK7F3", null],
    ["KK7F3QX", null],
    ["", null],
  ])("%j is read as %s", (typed, code) => expect(readTypedCode(typed)).toBe(code));
});

describe("The camera", () => {
  const watch = (...seen: [code: string, now: number, isPaused?: boolean][]) => {
    const codes: string[] = [];
    const see = createCodeWatcher((code) => codes.push(code));
    seen.forEach(([code, now, isPaused = false]) => see(code, now, isPaused));
    return codes;
  };

  it("reports a ticket once while it's held there", () => {
    expect(watch(["a", 5000], ["a", 6500], ["a", 8000])).toEqual(["a"]);
  });

  it("reports it again when it comes back later", () => {
    expect(watch(["a", 5000], ["a", 8000])).toEqual(["a", "a"]);
  });

  it("doesn't check the same ticket again when it's still there after the answer", () => {
    expect(watch(["a", 5000], ["a", 6500, true], ["a", 8000, true], ["a", 9500])).toEqual(["a"]);
  });

  it("reports the next ticket, also when it was held up too early", () => {
    expect(watch(["a", 5000], ["b", 5500, true], ["b", 6000])).toEqual(["a", "b"]);
  });
});
