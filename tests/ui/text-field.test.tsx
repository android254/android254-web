import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TextField } from "~/ui/text-field";

afterEach(cleanup);

function descriptionOf(field: HTMLElement) {
  const ids = field.getAttribute("aria-describedby")?.split(" ") ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent);
}

describe("TextField", () => {
  it.each([false, true])("sends what was typed with its form (multiline: %s)", (multiline) => {
    render(
      <form aria-label="Talk">
        <TextField name="title" label="Talk title" multiline={multiline} defaultValue="KSP" />
      </form>,
    );
    const field = screen.getByRole("textbox", { name: "Talk title" });
    fireEvent.change(field, { target: { value: "Zero-recomposition UI" } });
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Talk" });
    expect(new FormData(form).get("title")).toBe("Zero-recomposition UI");
  });

  it("says when it's required", () => {
    render(<TextField name="title" label="Talk title" required />);
    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Talk title (required)" });
    expect(field.required).toBe(true);
  });

  it("describes the field with its hint and has no error", () => {
    render(<TextField name="title" label="Talk title" hint="Keep it catchy" />);
    const field = screen.getByRole("textbox");
    expect(descriptionOf(field)).toEqual(["Keep it catchy"]);
    expect(field.hasAttribute("aria-invalid")).toBe(false);
  });

  it("replaces the hint with the error", () => {
    render(
      <TextField name="title" label="Talk title" hint="Keep it catchy" error="Enter a title" />,
    );
    const field = screen.getByRole("textbox");
    expect(descriptionOf(field)).toEqual(["Enter a title"]);
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(screen.queryByText("Keep it catchy")).toBeNull();
  });

  it("counts characters up to the limit", () => {
    render(<TextField name="title" label="Talk title" maxLength={65} defaultValue="KSP" />);
    const field = screen.getByRole<HTMLInputElement>("textbox");
    expect(field.maxLength).toBe(65);
    expect(screen.getByText("3/65")).toBeTruthy();
    fireEvent.change(field, { target: { value: "KSP in Compose" } });
    expect(screen.getByText("14/65")).toBeTruthy();
    expect(screen.getByText("14 of 65 characters")).toBeTruthy();
  });

  it("can't be used when disabled", () => {
    render(<TextField name="title" label="Talk title" disabled />);
    expect(screen.getByRole<HTMLInputElement>("textbox").disabled).toBe(true);
  });
});
