import { dateIn } from "./calendar";

export type SessionPhase = "UPCOMING" | "LIVE" | "ENDED";

export type SessionTimes = {
  startsAt: string;
  endsAt: string;
  // What an organiser's pick makes of it. Null while the planned times decide.
  stage: SessionPhase | null;
};

// The same rule as the app: a pick only counts on the session's own day.
export function phaseOf({ startsAt, endsAt, stage }: SessionTimes, now: Date): SessionPhase {
  if (stage && dateIn(startsAt) === dateIn(now.toISOString())) return stage;
  if (now.getTime() < Date.parse(startsAt)) return "UPCOMING";
  return now.getTime() < Date.parse(endsAt) ? "LIVE" : "ENDED";
}

// What's on, and what starts after it. Either can be missing.
export function nowAndNext<Session extends SessionTimes>(
  sessions: readonly Session[],
  at: Date,
): { now: Session | null; next: Session | null } {
  const inOrder = sessions.toSorted((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const first = (phase: SessionPhase) =>
    inOrder.find((session) => phaseOf(session, at) === phase) ?? null;
  return { now: first("LIVE"), next: first("UPCOMING") };
}
