import { describe, expect, it } from "vitest";
import { nowAndNext, phaseOf, type SessionPhase } from "~/features/meetup/session-phase";

const session = (start: string, end: string, stage: SessionPhase | null = null) => ({
  startsAt: `2027-01-23T${start}:00Z`,
  endsAt: `2027-01-23T${end}:00Z`,
  stage,
});
const at = (time: string, day = "2027-01-23") => new Date(`${day}T${time}:00Z`);

describe("phaseOf", () => {
  it.each([
    ["06:59", "UPCOMING"],
    ["07:00", "LIVE"],
    ["07:30", "ENDED"],
  ])("follows the planned times at %s", (time, phase) => {
    expect(phaseOf(session("07:00", "07:30"), at(time))).toBe(phase);
  });

  it("follows an organiser's pick over the times, on that day only", () => {
    const picked = session("07:00", "07:30", "LIVE");
    expect(phaseOf(picked, at("08:15"))).toBe("LIVE");
    expect(phaseOf(picked, at("08:15", "2027-01-24"))).toBe("ENDED");
  });
});

describe("nowAndNext", () => {
  const [first, second, third] = [
    session("07:00", "07:30"),
    session("07:30", "08:00"),
    session("08:00", "08:30"),
  ];

  it("gives what's on and the first to start after it", () => {
    expect(nowAndNext([third, first, second], at("07:10"))).toEqual({ now: first, next: second });
  });

  it("has nothing on before the first or in a gap, and nothing next after the last", () => {
    expect(nowAndNext([first], at("06:00"))).toEqual({ now: null, next: first });
    expect(nowAndNext([first], at("09:00"))).toEqual({ now: null, next: null });
  });
});
