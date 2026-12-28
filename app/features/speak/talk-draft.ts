import { useEffect, useSyncExternalStore } from "react";
import type { ApiFailure } from "~/core/api.server";
import type { Topic } from "~/features/topics/topics";
import { isSent, type Talk } from "./talk";
import type { TalkAnswers } from "./talk-answers";
import type { TalkFormResult } from "./talk-form";

// Keeps the open draft in the browser, so a step opens at once while the last one saves. Without
// scripts, the form's action saves each step instead. Never call this on the server, where the
// draft would be shared between visitors.

export type SaveRequest = { answers: TalkAnswers; submit: boolean; isSent: boolean };
export type SaveResult = { ok: true } | ApiFailure;
export type SaveStatus = "idle" | "changed" | "saving" | "saved" | "failed" | "signedOut";

export type Draft = {
  talk: Talk;
  // Only the first step loads the topics and the open months.
  topics: readonly Topic[] | null;
  months: readonly string[] | null;
  unsaved: TalkAnswers;
  // The backend changed the talk, so the copy here is out of date.
  stale: boolean;
};

const TIMEOUT_MILLIS = 25_000;
const SAVED: SaveResult = { ok: true };

let draft: Draft | null = null;
let queue: Promise<SaveResult> = Promise.resolve(SAVED);
let status: SaveStatus = "idle";
let sentTalk: Talk | null = null;
const listeners = new Set<() => void>();

function show(next: SaveStatus) {
  status = next;
  listeners.forEach((listener) => listener());
}

export function draftOf(id: string | null): Draft | null {
  return draft?.talk.id === id ? draft : null;
}

export function keepDraft(loaded: Pick<Draft, "talk" | "topics" | "months">): Draft {
  const open = draftOf(loaded.talk.id);
  if (!open) show("idle");
  const unsaved = open?.unsaved ?? {};
  draft = {
    ...loaded,
    talk: { ...loaded.talk, ...unsaved },
    topics: loaded.topics ?? open?.topics ?? null,
    months: loaded.months ?? open?.months ?? null,
    unsaved,
    stale: false,
  };
  return draft;
}

export function markStale(id: string) {
  const open = draftOf(id);
  if (open) open.stale = true;
}

export function addToDraft(open: Draft, { answers, addedTopic, invited }: TalkFormResult) {
  open.stale = false;
  if (addedTopic && !open.topics?.some(({ id }) => id === addedTopic.id)) {
    open.topics = [...(open.topics ?? []), addedTopic];
  }
  if (invited) {
    const others = open.talk.panelists.filter(({ member }) => member.id !== invited.member.id);
    open.talk = { ...open.talk, ...answers, panelists: [...others, invited] };
  }
}

export function changeDraft(open: Draft, answers: TalkAnswers) {
  const { talk } = open;
  const isNew = talk.status.type === "DRAFT" && !talk.status.lastSavedAt;
  const changed = Object.entries(answers).filter(
    ([name, value]) =>
      isNew || JSON.stringify(value) !== JSON.stringify(talk[name as keyof TalkAnswers]),
  );
  open.unsaved = { ...open.unsaved, ...Object.fromEntries(changed) };
  open.talk = {
    ...talk,
    ...answers,
    status: isSent(talk) ? talk.status : { type: "DRAFT", lastSavedAt: new Date().toISOString() },
  };
  // Reviewers can see a sent talk, so its changes wait for "Save changes".
  if (isSent(talk) && Object.keys(open.unsaved).length > 0) show("changed");
}

// Sends what isn't saved yet, after any save that's still running. A failed save is sent again with
// the next one.
export function saveDraft(open: Draft, { submit = false } = {}): Promise<SaveResult> {
  queue = queue.then(async () => {
    const answers = open.unsaved;
    if (Object.keys(answers).length === 0 && !submit) return SAVED;
    show("saving");
    const result = await send(open.talk.id, { answers, submit, isSent: isSent(open.talk) });
    // A refused submit still saved the answers.
    if (result.ok || (submit && result.reason === "invalid")) {
      open.unsaved = Object.fromEntries(
        Object.entries(open.unsaved).filter(
          ([name, value]) => answers[name as keyof TalkAnswers] !== value,
        ),
      );
    }
    if (result.ok && submit) {
      sentTalk = { ...open.talk, status: { type: "SUBMITTED", at: new Date().toISOString() } };
      draft = null;
    }
    const failed = !result.ok && Object.keys(open.unsaved).length > 0;
    show(failed ? (result.reason === "signedOut" ? "signedOut" : "failed") : "saved");
    return result;
  });
  return queue;
}

export function dropDraft(id: string) {
  if (!draftOf(id)) return;
  draft = null;
  show("idle");
}

// Pages that list talks wait for this, so they don't miss the last answers.
export async function finishSaving(): Promise<void> {
  await queue;
}

export function sentTalkOf(id: string | null): Talk | null {
  return sentTalk?.id === id ? sentTalk : null;
}

async function send(id: string, body: SaveRequest): Promise<SaveResult> {
  try {
    const response = await fetch(`/speak/save?${new URLSearchParams({ talk: id })}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // Lets the save finish if the page is closed.
      keepalive: true,
      signal: AbortSignal.timeout(TIMEOUT_MILLIS),
    });
    if (response.ok) return (await response.json()) as SaveResult;
  } catch {
    // Offline, or too slow.
  }
  return { ok: false, reason: "unavailable", field: null };
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function useSaveStatus(): SaveStatus {
  const current = useSyncExternalStore(
    subscribe,
    () => status,
    () => "idle" as const,
  );
  // The browser asks before it leaves a page whose answers aren't saved yet.
  useEffect(() => {
    if (current === "idle" || current === "saved") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [current]);
  return current;
}
