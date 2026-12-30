import { useEffect, useState } from "react";
import { useRevalidator } from "react-router";
import { meetupDayPath, type MeetupDay } from "./meetup-day";

const CHECK_EVERY_MILLIS = 30_000;
const TIMEOUT_MILLIS = 10_000;

// Keeps what's on now up to date while the page is open.
export function useMeetupDay(loaded: MeetupDay): MeetupDay {
  const [latest, setLatest] = useState<{ since: MeetupDay; day: MeetupDay } | null>(null);
  const { revalidate } = useRevalidator();
  const { eventId } = loaded;

  useEffect(() => {
    const leaving = new AbortController();
    let isAsking = false;
    const check = async () => {
      if (isAsking || document.hidden) return;
      isAsking = true;
      const answer = await askDay(eventId, leaving.signal);
      isAsking = false;
      if (leaving.signal.aborted || !answer) return;
      if (answer.day) setLatest({ since: loaded, day: answer.day });
      else void revalidate();
    };
    const timer = setInterval(check, CHECK_EVERY_MILLIS);
    document.addEventListener("visibilitychange", check);
    return () => {
      leaving.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [eventId, loaded, revalidate]);

  // A page that loaded again knows better.
  return latest?.since === loaded ? latest.day : loaded;
}

// Not a fetcher, for the same reason as the ticket's: a dropped connection would replace the page.
// Null when there was no answer. The day is null once it's over.
async function askDay(
  eventId: string,
  leaving: AbortSignal,
): Promise<{ day: MeetupDay | null } | null> {
  try {
    const signal = AbortSignal.any([leaving, AbortSignal.timeout(TIMEOUT_MILLIS)]);
    const response = await fetch(meetupDayPath(eventId), { signal });
    return response.ok ? { day: (await response.json()) as MeetupDay | null } : null;
  } catch {
    return null;
  }
}
