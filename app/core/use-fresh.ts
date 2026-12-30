import { useEffect, useState } from "react";
import { useRevalidator } from "react-router";

const CHECK_EVERY_MILLIS = 30_000;
const TIMEOUT_MILLIS = 10_000;

// Keeps something that changes during a meetup up to date while its page is open. `path` answers
// with the latest as JSON, or null when the whole page should load again. A null path never asks.
//
// Not a fetcher: React Router replaces the page with an error when a load fails, and people at a
// meetup lose their connection all the time.
export function useFresh<Value>(path: string | null, loaded: Value): Value {
  const [latest, setLatest] = useState<{ since: Value; value: Value } | null>(null);
  const { revalidate } = useRevalidator();

  useEffect(() => {
    if (!path) return;
    const leaving = new AbortController();
    let isAsking = false;
    const check = async () => {
      if (isAsking || document.hidden) return;
      isAsking = true;
      const answer = await ask<Value>(path, leaving.signal);
      isAsking = false;
      if (leaving.signal.aborted || !answer) return;
      if (answer.value !== null) setLatest({ since: loaded, value: answer.value });
      else void revalidate();
    };
    const timer = setInterval(check, CHECK_EVERY_MILLIS);
    document.addEventListener("visibilitychange", check);
    return () => {
      leaving.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [path, loaded, revalidate]);

  // A page that loaded again knows better.
  return latest?.since === loaded ? latest.value : loaded;
}

// Null when there was no answer.
async function ask<Value>(
  path: string,
  leaving: AbortSignal,
): Promise<{ value: Value | null } | null> {
  try {
    const signal = AbortSignal.any([leaving, AbortSignal.timeout(TIMEOUT_MILLIS)]);
    const response = await fetch(path, { signal });
    return response.ok ? { value: (await response.json()) as Value | null } : null;
  } catch {
    return null;
  }
}
