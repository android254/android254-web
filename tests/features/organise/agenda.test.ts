import { describe, expect, it } from "vitest";
import {
  blankSession,
  clashWith,
  endAfterMove,
  readBreak,
  readSession,
  readTimes,
  toBreakForm,
  toNewTimes,
  toSessionForm,
  writeSpeaker,
} from "~/features/organise/agenda-answers";
import { placesForBreak, toAgenda } from "~/features/organise/agenda.server";
import { compose, event, session, tea } from "./organise-data";

const at = (time: string) => new Date(`2099-02-20T${time}:00Z`);
const published = event({ status: "SCHEDULED" });
const sessions = [session(), tea, compose];
const agendaAt = (time: string, items = sessions, of = published) =>
  toAgenda({ event: of, sessions: items }, at(time));

function formOf(fields: Record<string, string | string[]>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    for (const one of [value].flat()) form.append(name, one);
  }
  return form;
}

describe("an agenda", () => {
  it("lets anything move before the day", () => {
    const { items, isRunning } = toAgenda(
      { event: published, sessions },
      new Date("2099-02-01T06:00:00Z"),
    );
    expect(isRunning).toBe(false);
    expect(items.map(({ above, below }) => [above, below])).toEqual([
      [null, "tea"],
      ["ktor", "compose"],
      ["tea", null],
    ]);
    expect(items.every(({ canStart }) => !canStart)).toBe(true);
  });

  it("keeps what has started in its place", () => {
    const { items } = agendaAt("06:10");
    expect(items.map(({ above, below }) => [above, below])).toEqual([
      [null, null],
      [null, "compose"],
      ["tea", null],
    ]);
  });

  it("follows the planned times until something is started", () => {
    const { items, isPicked } = agendaAt("06:10");
    expect(isPicked).toBe(false);
    expect(items[0]).toMatchObject({ live: "planned", canStart: true });
    expect(items[1]).toMatchObject({ live: null, isNext: true });
  });

  it("stays on the one that was started, past its time", () => {
    const picked = [
      { ...session(), stage: "LIVE" as const },
      { ...tea, stage: "UPCOMING" as const },
      { ...compose, stage: "UPCOMING" as const },
    ];
    const { items, isPicked } = agendaAt("06:40", picked);
    expect(isPicked).toBe(true);
    expect(items[0]).toMatchObject({ live: "started", canStart: false, canChangeTimes: true });
    expect(items[1]).toMatchObject({ live: null, isNext: true, canStart: true });
  });

  it("locks what's over", () => {
    const { items } = agendaAt("06:50");
    expect(items[0]).toMatchObject({ canEdit: true, canChangeTimes: false });
    expect(items[1]).toMatchObject({ canEdit: false, canChangeTimes: false });
  });

  it.each([
    ["ended", "10:30", published],
    ["cancelled", "06:10", event({ status: "CANCELLED" })],
  ])("can't be changed once it's %s", (_, time, of) => {
    const { isOpen, isRunning, items } = agendaAt(time, sessions, of);
    expect({ isOpen, isRunning }).toEqual({ isOpen: false, isRunning: false });
    expect(items.some((item) => item.canEdit || item.above || item.below)).toBe(false);
  });

  it("only offers a break places that haven't started", () => {
    const places = (time: string) => {
      const found = placesForBreak({ event: published, sessions }, at(time));
      return [found.canComeFirst, ...found.places.map(({ id }) => id)];
    };
    expect(places("05:00")).toEqual([true, "ktor", "tea", "compose"]);
    expect(places("06:35")).toEqual([false, "tea", "compose"]);
  });
});

describe("a session's answers", () => {
  const fields = {
    title: "Ktor in anger",
    description: "",
    format: "TALK",
    start: "09:00",
    end: "09:30",
    room: "",
  };
  const check = (changes: Record<string, string | string[]> = {}) =>
    toSessionForm(readSession(formOf({ ...fields, ...changes })), event());
  const errorsOf = (changes: Record<string, string | string[]>) => {
    const checked = check(changes);
    return checked.ok ? [] : Object.keys(checked.errors);
  };

  it("start when the last one ends, in the same room", () => {
    expect(blankSession(event(), sessions)).toMatchObject({
      start: "10:15",
      end: "10:45",
      room: "Hall A",
    });
    expect(blankSession(event(), [])).toMatchObject({ start: "09:00", end: "09:30" });
  });

  it("send members, saved speakers and typed names", () => {
    const speaker = [
      writeSpeaker({ kind: "speakerId", value: "spk", name: "Wanjiru & co" }),
      writeSpeaker({ kind: "memberId", value: "njeri", name: "Njeri Mwangi" }),
    ];
    expect(check({ speaker, speakerName: "Otieno Were" })).toEqual({
      ok: true,
      form: {
        title: "Ktor in anger",
        description: "",
        format: "TALK",
        startsAt: "2099-02-20T06:00:00.000Z",
        endsAt: "2099-02-20T06:30:00.000Z",
        room: null,
        speakers: [{ speakerId: "spk" }, { memberId: "njeri" }, { name: "Otieno Were" }],
      },
    });
  });

  it.each([
    ["title", { title: "Hi" }],
    ["format", { format: "BREAK" }],
    ["end", { end: "09:04" }],
    ["end", { end: "08:50" }],
    ["start", { start: "08:00" }],
    ["start", { start: "12:50", end: "13:10" }],
    ["start", { start: "" }],
    ["speakers", { speakerName: "a".repeat(81) }],
  ])("are refused for the %s", (field, changes) => {
    expect(errorsOf(changes)).toEqual([field]);
  });

  it("can start once the doors are open, and last five minutes", () => {
    expect(errorsOf({ start: "08:30", end: "08:35" })).toEqual([]);
  });

  it("know which session is on then", () => {
    const times = { startsAt: "2099-02-20T06:20:00Z", endsAt: "2099-02-20T06:35:00Z" };
    expect(clashWith(times, sessions)?.id).toBe("ktor");
    expect(clashWith(times, sessions, "ktor")?.id).toBe("tea");
    expect(clashWith({ ...times, startsAt: "2099-02-20T07:15:00Z" }, [compose])).toBeUndefined();
  });
});

describe("a break's answers", () => {
  const check = (changes = {}) =>
    toBreakForm(
      readBreak(formOf({ title: "Tea break", minutes: "15", after: "ktor", ...changes })),
    );

  it("say what it follows, unless it comes first", () => {
    expect(check()).toEqual({
      ok: true,
      form: { title: "Tea break", minutes: 15, after: "ktor" },
    });
    expect(check({ after: "start" })).toEqual({
      ok: true,
      form: { title: "Tea break", minutes: 15 },
    });
  });

  it.each(["", "4", "181", "7.5"])("refuse a length of '%s'", (minutes) => {
    expect(check({ minutes })).toMatchObject({
      ok: false,
      errors: { minutes: expect.any(String) },
    });
  });
});

describe("new times", () => {
  const previous = {
    previousStartsAt: "2099-02-20T06:00:00.000Z",
    previousEndsAt: "2099-02-20T06:30:00.000Z",
  };
  const check = (changes = {}) =>
    toNewTimes(
      readTimes(formOf({ start: "09:00", end: "09:40", moveLater: "on", ...previous, ...changes })),
    );

  it("send what they were before, to notice someone else's change", () => {
    expect(check()).toEqual({
      ok: true,
      times: {
        ...previous,
        startsAt: previous.previousStartsAt,
        endsAt: "2099-02-20T06:40:00.000Z",
        moveLater: true,
      },
    });
  });

  it("last at least five minutes", () => {
    expect(check({ end: "09:03" })).toMatchObject({
      ok: false,
      errors: { end: expect.any(String) },
    });
  });

  it("keep the length when the start moves", () => {
    expect(endAfterMove("09:00", "09:20", "09:30")).toBe("09:50");
  });
});
