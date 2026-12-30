export type SavedSessions = {
  savedIds: string[];
  // How many people saved each session the member speaks at.
  counts: Record<string, number>;
};

export type SaveSessionResult = { done: true } | { problem: "failed"; sessionId: string };

// Which session it's about, on a page that also has other answers.
export const unsavedIdIn = (answer: object | undefined): string | null =>
  answer && "sessionId" in answer && typeof answer.sessionId === "string" ? answer.sessionId : null;

export const saveCountLabel = (count: number) =>
  `${count} ${count === 1 ? "person" : "people"} saved your session`;
