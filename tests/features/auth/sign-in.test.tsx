import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignIn } from "~/features/auth/sign-in";
import { signInContentFor } from "~/features/auth/sign-in-content";
import SignInRoute from "~/routes/sign-in";

let prefersReducedMotion = false;

beforeEach(() => {
  prefersReducedMotion = false;
  vi.stubGlobal("matchMedia", () => ({ matches: prefersReducedMotion }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderSignIn(returnTo: string) {
  const Stub = createRoutesStub([
    {
      path: "*",
      Component: () => <SignIn content={signInContentFor(returnTo)} returnTo={returnTo} />,
    },
  ]);
  render(<Stub />);
}

describe("sign-in page", () => {
  it.each([
    ["/", "Karibu Android254"],
    ["/privacy", "Karibu Android254"],
    ["/speakers", "Karibu Android254"],
    ["/speak", "Sign in to submit a talk"],
    ["/speak/draft?step=2", "Sign in to submit a talk"],
    ["/sponsor?tier=gold", "Sign in to sponsor a meetup"],
    ["/donate", "Sign in to make a gift"],
  ])("for %s says %s", (returnTo, title) => {
    renderSignIn(returnTo);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeDefined();
  });

  it.each(["/speak", "/sponsor", "/donate?from=menu"])(
    "gives %s the general welcome, because it has no form",
    async (returnTo) => {
      const Stub = createRoutesStub([
        { path: "/sign-in", Component: SignInRoute, loader: () => ({ returnTo }) },
      ]);
      render(<Stub initialEntries={["/sign-in"]} />);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Karibu Android254" }),
      ).toBeDefined();
    },
  );

  it("offers GitHub only and remembers the page to return to", () => {
    renderSignIn("/speak?step=2");
    const buttons = screen.getAllByRole<HTMLButtonElement>("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Continue with GitHub"]);
    const form = buttons[0]?.form as HTMLFormElement;
    expect(form.method).toBe("post");
    expect(form.getAttribute("action")).toBe("/auth/github");
    expect(new FormData(form).get("returnTo")).toBe("/speak?step=2");
  });

  it("opens the rules people agree to in a new tab", () => {
    renderSignIn("/speak");
    for (const [name, page] of [
      [/^Code of Conduct/, "/code-of-conduct"],
      [/^Terms/, "/terms"],
    ] as const) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("href")).toBe(page);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.textContent).toContain("opens in a new tab");
    }
  });

  it("shows that GitHub is opening, and is ready again when someone comes back", () => {
    renderSignIn("/");
    const button = screen.getByRole<HTMLButtonElement>("button");
    const form = button.form as HTMLFormElement;
    expect(fireEvent.submit(form)).toBe(true);
    expect(button.textContent).toBe("Opening GitHub…");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(fireEvent.submit(form)).toBe(false);
    fireEvent(window, new Event("pageshow"));
    expect(button.textContent).toBe("Continue with GitHub");
  });
});

describe("badge", () => {
  // Only one side faces the visitor. Each turn swaps them.
  function rolesSeen(seconds: number) {
    const seen: (string | undefined)[] = [];
    for (let second = 0; second <= seconds; second += 1) {
      const sides = [...document.querySelectorAll<HTMLElement>("[data-role]")];
      const degrees = Number(/\d+/.exec(sides[0]?.parentElement?.style.transform ?? "")?.[0] ?? 0);
      const role = sides[(degrees / 180) % 2]?.dataset.role;
      if (role !== seen.at(-1)) seen.push(role);
      act(() => vi.advanceTimersByTime(1000));
    }
    return seen;
  }

  it.each([
    ["/", ["Member", "Speaker", "Sponsor", "Supporter", "Member"]],
    ["/speak/pitch", ["Speaker"]],
    ["/sponsor", ["Sponsor"]],
    ["/donate", ["Supporter"]],
  ])("for %s shows only the roles that fit, once each", (returnTo, roles) => {
    vi.useFakeTimers();
    renderSignIn(returnTo);
    expect(rolesSeen(60)).toEqual(roles);
  });

  it("stays still for people who turn animations off", () => {
    vi.useFakeTimers();
    prefersReducedMotion = true;
    renderSignIn("/");
    expect(rolesSeen(60)).toEqual(["Member"]);
  });

  it("is skipped by screen readers", () => {
    renderSignIn("/");
    expect(screen.getByText("Member").closest("[aria-hidden=true]")).not.toBeNull();
  });
});

describe("greeting", () => {
  function namesSeen(seconds: number) {
    const seen: (string | null | undefined)[] = [];
    for (let elapsed = 0; elapsed <= seconds * 1000; elapsed += 45) {
      const name = screen.getByRole("heading", { level: 1 }).lastElementChild?.lastElementChild;
      if (name?.textContent !== seen.at(-1)) seen.push(name?.textContent);
      act(() => vi.advanceTimersByTime(45));
    }
    return seen;
  }

  it("keeps swapping between the two names", () => {
    vi.useFakeTimers();
    renderSignIn("/");
    const names = namesSeen(40).filter((name) => name === "Android254" || name === "KotlinKenya");
    expect(names.slice(0, 5)).toEqual([
      "Android254",
      "KotlinKenya",
      "Android254",
      "KotlinKenya",
      "Android254",
    ]);
    expect(screen.getByRole("heading", { level: 1, name: "Karibu Android254" })).toBeDefined();
  });

  it("stays on the first name for people who turn animations off", () => {
    vi.useFakeTimers();
    prefersReducedMotion = true;
    renderSignIn("/");
    expect(namesSeen(30)).toEqual(["Android254"]);
  });
});
