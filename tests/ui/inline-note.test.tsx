import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { InlineNote } from "~/ui/inline-note";

afterEach(cleanup);

describe("InlineNote", () => {
  it("shows its title and text, without anything to press", () => {
    render(<InlineNote title="Blind review">Reviewers don’t see your name.</InlineNote>);
    expect(screen.getByText("Blind review")).toBeTruthy();
    expect(screen.getByText("Reviewers don’t see your name.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("leaves its icon out for screen readers", () => {
    render(
      <InlineNote title="Couldn’t save" tone="error">
        Try again.
      </InlineNote>,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });
});
