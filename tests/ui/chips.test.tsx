import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Chips } from "~/ui/chips";

afterEach(cleanup);

const tracks = [
  { value: "compose", label: "Jetpack Compose" },
  { value: "kmp", label: "Kotlin Multiplatform" },
  { value: "ai", label: "AI & ML" },
];

function renderChips(props: Partial<Parameters<typeof Chips>[0]> = {}) {
  render(
    <form aria-label="Talk">
      <Chips label="Tracks" name="track" options={tracks} {...props} />
    </form>,
  );
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Talk" });
  return { sent: () => new FormData(form).getAll("track") };
}

describe("Chips", () => {
  it("sends every one that's picked", () => {
    const { sent } = renderChips({ defaultValues: ["compose"] });
    fireEvent.click(screen.getByRole("checkbox", { name: "AI & ML" }));
    expect(sent()).toEqual(["compose", "ai"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Jetpack Compose" }));
    expect(sent()).toEqual(["ai"]);
  });

  it("can take one answer only", () => {
    const { sent } = renderChips({ pickOne: true, defaultValues: ["compose"] });
    expect(screen.getByRole("radiogroup", { name: "Tracks" })).toBeDefined();
    fireEvent.click(screen.getByRole("radio", { name: "Kotlin Multiplatform" }));
    expect(sent()).toEqual(["kmp"]);
  });

  it("says how many to pick, then what's wrong", () => {
    renderChips({ overline: "Pick 1 to 3", error: "Pick at least one track" });
    const group = screen.getByRole("group", { name: /Pick 1 to 3\s*Tracks/ });
    const message = document.getElementById(group.getAttribute("aria-describedby") ?? "");
    expect(message?.textContent).toBe("Pick at least one track");
    for (const chip of screen.getAllByRole("checkbox")) {
      expect(chip.getAttribute("aria-invalid")).toBe("true");
    }
  });

  it("sends nothing when disabled", () => {
    const { sent } = renderChips({ defaultValues: ["compose"], disabled: true });
    expect(sent()).toEqual([]);
  });

  it("stops at the limit and says why", () => {
    const max = { count: 2, message: "You can pick up to 2 tracks" };
    const { sent } = renderChips({ max, defaultValues: ["compose", "kmp"] });
    expect(screen.queryByText(max.message)).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "AI & ML" }));
    expect(sent()).toEqual(["compose", "kmp"]);
    expect(screen.getByRole("status").textContent).toBe(max.message);
    fireEvent.click(screen.getByRole("checkbox", { name: "Jetpack Compose" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "AI & ML" }));
    expect(sent()).toEqual(["kmp", "ai"]);
    expect(screen.queryByText(max.message)).toBeNull();
  });
});
