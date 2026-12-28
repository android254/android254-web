import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { OptionCards } from "~/ui/option-cards";

afterEach(cleanup);

const formats = [
  { value: "LIGHTNING", title: "Lightning talk", description: "A quick hack.", badge: "15 min" },
  { value: "FULL_SESSION", title: "Full session", badge: "35 min" },
  { value: "OTHER", title: "Something else" },
];

function renderCards(props: Partial<Parameters<typeof OptionCards>[0]> = {}) {
  render(
    <form aria-label="Talk">
      <OptionCards label="Format" name="format" options={formats} {...props} />
    </form>,
  );
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Talk" });
  return { sent: () => new FormData(form).getAll("format") };
}

const description = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;

describe("OptionCards", () => {
  it("sends the one that was picked last", () => {
    const { sent } = renderCards();
    expect(sent()).toEqual([]);
    fireEvent.click(screen.getByText("A quick hack."));
    expect(sent()).toEqual(["LIGHTNING"]);
    fireEvent.click(screen.getByText("Something else"));
    expect(sent()).toEqual(["OTHER"]);
  });

  it("starts on the saved answer", () => {
    const { sent } = renderCards({ defaultValue: "FULL_SESSION" });
    expect(screen.getByRole<HTMLInputElement>("radio", { name: /Full session/ }).checked).toBe(
      true,
    );
    expect(sent()).toEqual(["FULL_SESSION"]);
  });

  it("names each card with its title, description and badge", () => {
    renderCards();
    const names = [/^Lightning talk\s*A quick hack\.\s*15 min$/, /^Full session\s*35 min$/];
    for (const name of names) expect(screen.getByRole("radio", { name })).toBeDefined();
  });

  it("says what's wrong in place of the hint", () => {
    renderCards({ hint: "Pick one", error: "Pick a format", required: true });
    const group = screen.getByRole("radiogroup", { name: "Format" });
    expect(description(group)).toBe("Pick a format");
    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(group.getAttribute("aria-required")).toBe("true");
    expect(screen.queryByText("Pick one")).toBeNull();
  });

  it("sends nothing when disabled", () => {
    const { sent } = renderCards({ defaultValue: "OTHER", disabled: true });
    expect(sent()).toEqual([]);
  });
});
