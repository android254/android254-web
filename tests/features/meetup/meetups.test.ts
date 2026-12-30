// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { readConfig } from "~/core/config.server";
import { hoursOf } from "~/features/meetup/meetup-dates.server";
import { loadMeetups, loadNextMeetup } from "~/features/meetup/meetups.server";

const config = readConfig({
  SUPABASE_URL: "https://project.supabase.test",
  SUPABASE_PUBLISHABLE_KEY: "key",
});

const event = {
  id: "evt",
  title: "January meetup",
  starts_at: "2027-01-24T06:30:00+00:00",
  ends_at: "2100-01-24T10:00:00+00:00",
  capacity: 80,
  status: "SCHEDULED",
  venue: { name: "iHub Nairobi", address: "Senteu Plaza" },
  sessions: [
    {
      id: "ses",
      title: "Ktor in anger",
      starts_at: "2027-01-24T06:45:00+00:00",
      speakers: [{ speaker: { name: "Wanjiru Kamau" } }, { speaker: { name: "Otieno Were" } }],
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubBackend(events: () => Response, counts = { going_count: 42, session_count: 4 }) {
  const requests: URL[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : input);
    requests.push(url);
    return url.pathname.endsWith("/event_counts")
      ? Response.json([{ event_id: "evt", ...counts }])
      : events();
  });
  return requests;
}

describe("loadNextMeetup", () => {
  it("shows the date and time in Nairobi", async () => {
    stubBackend(() => Response.json([event]));
    expect(await loadNextMeetup(config)).toEqual({
      id: "evt",
      isCancelled: false,
      isOver: false,
      isToday: false,
      title: "January meetup",
      startsAt: "2027-01-24T06:30:00.000Z",
      date: "24 Jan 2027",
      time: "9:30 AM EAT",
      venue: "iHub Nairobi, Senteu Plaza",
      seatsLeft: 38,
      goingCount: 42,
      sessionCount: 4,
      isWorkshop: false,
      day: { month: "Jan", date: "24", weekday: "Sun" },
      talks: [
        {
          id: "ses",
          title: "Ktor in anger",
          time: "9:45 AM",
          speakers: ["Wanjiru Kamau", "Otieno Were"],
        },
      ],
    });
  });

  it("asks for the earliest meetup that isn't over or cancelled", async () => {
    const requests = stubBackend(() => Response.json([event]));
    await loadNextMeetup(config);
    const [request] = requests;
    expect(request?.searchParams.get("status")).toBe("eq.SCHEDULED");
    expect(request?.searchParams.get("ends_at")).toMatch(/^gt\./);
    expect(request?.searchParams.get("order")).toBe("starts_at.asc,id.asc");
    expect(request?.searchParams.get("sessions.format")).toBe("neq.BREAK");
  });

  it("never counts fewer than zero seats", async () => {
    stubBackend(() => Response.json([event]), { going_count: 81, session_count: 4 });
    expect((await loadNextMeetup(config))?.seatsLeft).toBe(0);
  });

  it("has no venue when it's online and no seats to count without a limit", async () => {
    stubBackend(() => Response.json([{ ...event, venue: null, capacity: null }]));
    expect(await loadNextMeetup(config)).toMatchObject({ venue: null, seatsLeft: null });
  });

  it("is null with no upcoming meetup", async () => {
    stubBackend(() => Response.json([]));
    expect(await loadNextMeetup(config)).toBeNull();
  });

  it("is null, and says so in the log, when the backend fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    stubBackend(() => Response.json({ message: "Down" }, { status: 400 }));
    expect(await loadNextMeetup(config)).toBeNull();
    expect(log).toHaveBeenCalledOnce();
  });

  it("is null when Supabase isn't configured", async () => {
    expect(await loadNextMeetup(readConfig({}))).toBeNull();
  });
});

describe("hoursOf", () => {
  it.each([
    ["06:15", "06:45", "9:15 – 9:45 AM"],
    ["08:15", "09:00", "11:15 AM – 12:00 PM"],
    ["09:00", "10:30", "12:00 – 1:30 PM"],
  ])("writes %s to %s UTC as %s", (start, end, hours) => {
    expect(hoursOf(`2027-01-24T${start}:00Z`, `2027-01-24T${end}:00Z`)).toBe(hours);
  });
});

describe("loadMeetups", () => {
  it("splits them by when they end", async () => {
    const requests = stubBackend(() => Response.json([event]));
    const meetups = await loadMeetups(config);
    expect(meetups?.upcoming[0]).toMatchObject({ id: "evt", goingCount: 42, seatsLeft: 38 });
    const ends = requests.map((request) => request.searchParams.get("ends_at")?.split(".")[0]);
    expect(ends.slice(0, 2)).toEqual(["gt", "lte"]);
  });

  it("is null when the backend fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubBackend(() => Response.json({ message: "Down" }, { status: 400 }));
    expect(await loadMeetups(config)).toBeNull();
  });
});
