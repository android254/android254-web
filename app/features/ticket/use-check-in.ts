import { useEffect, useState } from "react";
import { isEventDay } from "~/features/meetup/calendar";
import { checkInPath, type CheckedIn, type Ticket } from "./ticket";

const CHECK_EVERY_MILLIS = 3_000;
const TIMEOUT_MILLIS = 10_000;

// Notices the check-in at the door while the ticket is open, on the day of the event.
export function useCheckIn({ eventId, startsAt, endsAt, checkedIn }: Ticket): CheckedIn | null {
  const [noticed, setNoticed] = useState<CheckedIn | null>(null);
  const latest = checkedIn ?? noticed;
  const isWaiting = latest === null;

  useEffect(() => {
    if (!isWaiting) return;
    const leaving = new AbortController();
    let isAsking = false;
    const check = async () => {
      if (isAsking || document.hidden || !isEventDay({ startsAt, endsAt }, new Date())) return;
      isAsking = true;
      const answer = await askCheckIn(eventId, leaving.signal);
      isAsking = false;
      if (!leaving.signal.aborted) setNoticed(answer);
    };
    const timer = setInterval(check, CHECK_EVERY_MILLIS);
    document.addEventListener("visibilitychange", check);
    return () => {
      leaving.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [isWaiting, eventId, startsAt, endsAt]);

  return latest;
}

// Not a fetcher: it loads the route's code when it first asks, and React Router reloads the page if
// that fails. Someone without a connection at the door would lose their ticket.
async function askCheckIn(eventId: string, leaving: AbortSignal): Promise<CheckedIn | null> {
  try {
    const signal = AbortSignal.any([leaving, AbortSignal.timeout(TIMEOUT_MILLIS)]);
    const response = await fetch(checkInPath(eventId), { signal });
    return response.ok ? ((await response.json()) as CheckedIn | null) : null;
  } catch {
    return null;
  }
}
