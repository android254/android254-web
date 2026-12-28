import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StepProgressHeader } from "~/ui/step-progress-header";

afterEach(cleanup);

describe("StepProgressHeader", () => {
  it.each([
    [1, "The pitch", 0.25],
    [2, "Content", 0.5],
    [4, "Materials", 1],
  ])("names step %i and fills the bar to match", (step, label, filled) => {
    render(<StepProgressHeader step={step} total={4} label={label} />);
    const bar = screen.getByRole<HTMLProgressElement>("progressbar", {
      name: `Step ${step} of 4 · ${label}`,
    });
    expect(bar.position).toBe(filled);
  });
});
