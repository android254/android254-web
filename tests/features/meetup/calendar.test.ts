import { describe, expect, it } from "vitest";
import { calendarOf, dateIn, leadUpTo } from "~/features/meetup/calendar";
import { summary } from "./meetup-data";

const on = (startsAt: string, changes = {}) => ({ ...summary, startsAt, ...changes });
const january = on("2027-01-24T06:30:00Z");
const open = (search = "", meetups = [january], today = "2027-01-10") =>
  calendarOf(meetups, new URLSearchParams(search), today);

describe("calendar", () => {
  it("uses the day it is in Nairobi", () => {
    expect(dateIn("2027-01-23T20:59:00Z")).toBe("2027-01-23");
    expect(dateIn("2027-01-23T21:00:00Z")).toBe("2027-01-24");
  });

  it("puts every day under its weekday", () => {
    const { month, blanks, days } = open();
    // January 1st, 2027 is a Friday.
    expect([month, blanks, days.length]).toEqual(["2027-01", 5, 31]);
    expect(days.filter(({ events }) => events.length > 0).map(({ date }) => date)).toEqual([
      "2027-01-24",
    ]);
    expect(open("month=2028-02", [january], "2027-06-01").days).toHaveLength(29);
  });

  it("opens on the next event that isn't cancelled, or on today", () => {
    const cancelled = on("2026-12-30T06:00:00Z", { isCancelled: true });
    expect(open("", [cancelled, january], "2026-12-29").month).toBe("2027-01");
    expect(open("", [cancelled], "2026-12-29").month).toBe("2026-12");
  });

  it("goes from the first event to a year from now", () => {
    const meetups = [on("2026-12-26T15:00:00Z", { isOver: true }), january];
    expect(open("", meetups)).toMatchObject({ previous: "2026-12", next: "2027-02" });
    expect(open("month=2026-12", meetups)).toMatchObject({ previous: null, next: "2027-01" });
    expect(open("month=2028-01", meetups)).toMatchObject({ previous: "2027-12", next: null });
    expect(open("month=2028-02", meetups).month).toBe("2027-01");
  });

  it("counts the events in each month of the year", () => {
    const { year } = open("", [january, on("2027-01-30T06:30:00Z")]);
    expect(year).toHaveLength(12);
    expect(year[0]).toEqual({ month: "2027-01", eventCount: 2, isInRange: true });
    expect(open()).toMatchObject({ previousYear: null, nextYear: "2028-01" });
    expect(open("month=2028-01")).toMatchObject({ previousYear: "2027-01", nextYear: null });
    expect(open("month=2028-01").year[1]).toMatchObject({ month: "2028-02", isInRange: false });
  });

  it.each([
    ["2027-01-10", "today"],
    ["2027-01-11", "tomorrow"],
    ["2027-01-24", "in 14 days"],
  ])("says how far off %s is", (date, label) => {
    expect(leadUpTo(date, "2027-01-10")).toBe(label);
  });

  it("keeps the picked day while showing another month", () => {
    const { month, selected } = open("date=2027-01-24&month=2027-03");
    expect([month, selected?.date]).toEqual(["2027-03", "2027-01-24"]);
  });

  it.each(["date=2027-01-25", "date=2027-02-31", "date=nonsense", "month=2027-13", "month=x"])(
    "ignores %s",
    (search) => {
      expect(open(search)).toMatchObject({ month: "2027-01", selected: null });
    },
  );
});
