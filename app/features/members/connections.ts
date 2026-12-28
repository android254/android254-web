import { ageOf } from "~/core/age";
import type { Topic } from "~/features/topics/topics";
import { membersPath, toRow, type Member, type MemberRow } from "./members";

export const connectionsPath = `${membersPath}/connections`;

export const NOTE_MAX = 200;

export type ApiRequest = { member: Member; note: string | null; sentAt: string };

export type ApiConnectionState =
  | { type: "NOT_CONNECTED" }
  | { type: "CONNECTED" }
  | { type: "REQUEST_SENT" }
  | { type: "REQUEST_RECEIVED"; request: ApiRequest };

// What there is between the viewer and a member.
export type Connection =
  | { type: "none" }
  | { type: "sent" }
  | { type: "received"; note: string | null }
  | { type: "connected" };

// The API can add types, so one this site doesn't know counts as not connected, as in the app.
export function toConnection(state: ApiConnectionState): Connection {
  switch (state.type) {
    case "CONNECTED":
      return { type: "connected" };
    case "REQUEST_SENT":
      return { type: "sent" };
    case "REQUEST_RECEIVED":
      return { type: "received", note: state.request.note };
    default:
      return { type: "none" };
  }
}

export type RequestRow = MemberRow & { note: string | null; sentAt: string; age: string };

export function toRequestRow(
  { member, note, sentAt }: ApiRequest,
  viewer: Member,
  topics: readonly Topic[],
  now: Date,
): RequestRow {
  return { ...toRow(member, viewer, topics), note, sentAt, age: ageOf(new Date(sentAt), now) };
}

const intents = ["mentor", "connect", "withdraw", "accept", "ignore", "restore", "remove"] as const;
export type MemberIntent = (typeof intents)[number];

export const readIntent = (form: FormData): MemberIntent | undefined =>
  intents.find((intent) => intent === form.get("intent"));

// "gone" is something that was undone in the meantime, such as a request that was withdrawn.
export type MemberProblem = "failed" | "gone" | "note" | "mentor";

// What came of something a member did on another member's page.
export type MemberResult = {
  intent?: MemberIntent;
  done?: true;
  problem?: MemberProblem;
};

export const problemTexts: Record<MemberProblem, string> = {
  failed: "Check your connection and try again.",
  gone: "It isn’t there any more, so there’s nothing to change.",
  note: `Keep your note to ${NOTE_MAX} characters.`,
  mentor: "They aren’t taking mentees right now.",
};

// Forms send a line break as two characters, and the field counts one.
export function readNote(form: FormData): string | null {
  const note = String(form.get("note") ?? "").replace(/\r\n/g, "\n");
  return note.trim() || null;
}
