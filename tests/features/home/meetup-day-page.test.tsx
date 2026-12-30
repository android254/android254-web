import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MeetupDay } from "~/features/home/meetup-day";
import { MeetupDayPage } from "~/features/home/meetup-day-page";
import { day } from "./meetup-day-data";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2027-01-23T06:20:00Z") });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

type Answers = { day?: () => MeetupDay | null; checkIn?: () => object | null };

// Opens the page, then answers what it asks for while it's open.
function open(
  given: Partial<MeetupDay> = {},
  { day: latest = () => day(given), checkIn = () => null }: Answers = {},
  isOrganising = false,
) {
  vi.stubGlobal("fetch", async (path: string) =>
    Response.json(path.endsWith("/day") ? latest() : checkIn()),
  );
  const loads = { times: 0 };
  const loaded = day(given);
  const Stub = createRoutesStub([
    {
      path: "/",
      loader: () => {
        loads.times += 1;
        return null;
      },
      HydrateFallback: () => null,
      Component: () => (
        <MeetupDayPage day={loaded} name="Zawadi Otieno" isOrganising={isOrganising} />
      ),
    },
  ]);
  render(<Stub hydrationData={{ loaderData: { "0": null } }} />);
  return loads;
}
const wait = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1_000));
const linkTo = (name: string | RegExp) => screen.getByRole("link", { name }).getAttribute("href");

describe("The home page on the day", () => {
  it("greets the member and shows the day", () => {
    open();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("It’s meetup day, Zawadi");
    expect(screen.getByText("Today · Doors open 8:30 AM")).toBeDefined();
    expect(screen.getByText("Now · 9:15 – 9:45 AM")).toBeDefined();
    expect(screen.getByRole("heading", { name: "Ktor in anger" })).toBeDefined();
    expect(screen.getByText("Next · 9:45 – 10:00 AM")).toBeDefined();
    expect(linkTo("See all")).toBe("/events/evt");
    expect(linkTo("Open the map")).toBe("https://maps.example/ihub");
    expect(screen.getByText("Wi-Fi: Android254")).toBeDefined();
    expect(screen.getByText("Kasha Health")).toBeDefined();
  });

  it("leaves out what there isn't", () => {
    const { venue } = day();
    open({ now: null, next: null, host: null, venue: { ...venue, wifi: null, mapUrl: null } });
    expect(screen.queryByRole("heading", { name: "Sessions" })).toBeNull();
    expect(screen.queryByText(/Wi-Fi/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Today’s host" })).toBeNull();
  });

  it("shows the ticket, then only that they're in", async () => {
    let checkedIn: object | null = null;
    open({}, { checkIn: () => checkedIn });
    expect(screen.getByRole("img", { name: "Your ticket’s QR code" })).toBeDefined();
    expect(linkTo("Open my ticket")).toBe("/events/evt/ticket");
    checkedIn = { time: "9:21 AM", isRecent: true };
    await wait(4);
    expect(screen.queryByRole("img", { name: "Your ticket’s QR code" })).toBeNull();
    expect(screen.getByText("Checked in · 9:21 AM")).toBeDefined();
    expect(linkTo(/Checked in/)).toBe("/events/evt/ticket");
  });

  it("follows what the organisers start", async () => {
    let latest = day();
    open({}, { day: () => latest });
    latest = day({ now: day().next, next: null });
    await wait(31);
    expect(screen.getByText("Now · 9:45 – 10:00 AM")).toBeDefined();
    expect(screen.queryByText("Ktor in anger")).toBeNull();
  });

  it("keeps what's on screen when the connection drops", async () => {
    open();
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Offline")));
    await wait(31);
    expect(screen.getByText("Ktor in anger")).toBeDefined();
  });

  it("loads the usual page once the meetup is over", async () => {
    const loads = open({}, { day: () => null });
    await wait(31);
    expect(loads.times).toBe(1);
  });

  it("copies the Wi-Fi password", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Copy the Wi-Fi password" }));
    await wait(0);
    expect(writeText).toHaveBeenCalledWith("compose2027");
    expect(screen.getAllByRole("status").map((it) => it.textContent)).toContain("Copied");
  });

  it("lets organisers check people in and manage it", () => {
    open();
    expect(screen.queryByRole("link", { name: "Manage meetup" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Check people in" })).toBeNull();
    cleanup();
    open({}, {}, true);
    expect(linkTo("Manage meetup")).toBe("/organise/evt");
    expect(linkTo("Check people in")).toBe("/organise/evt/check-in");
  });
});
