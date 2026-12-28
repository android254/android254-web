import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createRoutesStub } from "react-router";
import { Button, ButtonLink } from "~/ui/button";

afterEach(cleanup);

function renderForm(props: { busy?: boolean; disabled?: boolean }) {
  let sent = 0;
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        sent += 1;
      }}
    >
      <Button type="submit" {...props}>
        Submit a talk
      </Button>
    </form>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Submit a talk" }));
  return sent;
}

describe("Button", () => {
  it("submits its form", () => {
    expect(renderForm({})).toBe(1);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("can't be pressed again while busy, keeps focus and says so", () => {
    expect(renderForm({ busy: true })).toBe(0);
    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Submit a talk" });
    button.focus();
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Please wait");
  });

  it("does nothing when disabled", () => {
    expect(renderForm({ disabled: true })).toBe(0);
    expect(screen.getByRole<HTMLButtonElement>("button").disabled).toBe(true);
  });

  it("runs an action without submitting the form around it", () => {
    let pressed = 0;
    let sent = 0;
    render(
      <form onSubmit={() => (sent += 1)}>
        <Button onClick={() => (pressed += 1)}>Add a speaker</Button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add a speaker" }));
    expect([pressed, sent]).toEqual([1, 0]);
  });
});

describe("ButtonLink", () => {
  it("shows it's working while the page loads, and opens it once", async () => {
    let loads = 0;
    const Stub = createRoutesStub([
      { path: "/", Component: () => <ButtonLink to="/slow">Submit a talk</ButtonLink> },
      {
        path: "/slow",
        Component: () => <h1>Slow page</h1>,
        loader: () => {
          loads += 1;
          return new Promise((done) => setTimeout(() => done(null), 50));
        },
      },
    ]);
    render(<Stub />);
    const link = await screen.findByRole("link", { name: "Submit a talk" });
    expect(link.getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(link);
    await waitFor(() => expect(link.getAttribute("aria-disabled")).toBe("true"));
    fireEvent.click(link);
    await screen.findByRole("heading", { name: "Slow page" });
    expect(loads).toBe(1);
  });
});
