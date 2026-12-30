import { managePath } from "~/features/organise/organise";

export const checkInDeskPath = (id: string) => `${managePath(id)}/check-in`;
export const latestCheckInsPath = (id: string) => `${checkInDeskPath(id)}/latest`;

export type Arrival = {
  name: string;
  photoUrl: string | null;
  // Such as "9:41 AM".
  time: string;
  // Such as "Speaker".
  entry: string;
};

// What changes at the door, also when another organiser checks someone in.
export type Desk = {
  checkedIn: number;
  // Newest first.
  recent: Arrival[];
  // Sent with an undo, so sending it again never undoes a second person.
  undoKey: string;
};

export type Outcome =
  | ({ type: "checkedIn" } & Arrival)
  | ({ type: "alreadyIn" } & Omit<Arrival, "entry">)
  | { type: "notOnList" }
  | { type: "undone"; name: string };

export type CheckInProblem = "failed" | "signedOut" | "refused" | "notATicket" | "nothingToUndo";

export type CheckInAnswer = {
  outcome?: Outcome;
  problem?: CheckInProblem;
  // About the typed code.
  error?: string;
  // What was typed, for a page that loads again without scripts.
  typed?: string;
  desk?: Desk;
};

// Codes are read out loud and typed in many ways, such as "kk7 f3q".
export function readTypedCode(typed: string): string | null {
  const code = typed.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

export const isTicketCode = (scanned: string) =>
  /^A254:tkt_[0-9a-f]{32}-[A-Z0-9]{6}$/.test(scanned);

const REREAD_GAP_MILLIS = 2_000;

// Reports each code the camera sees once, until it has been out of view for a moment.
export function createCodeWatcher(onCode: (code: string) => void) {
  let last = { code: "", at: 0 };
  return (code: string, now: number, isPaused: boolean) => {
    const isStillThere = code === last.code && now - last.at < REREAD_GAP_MILLIS;
    if (isPaused && !isStillThere) return;
    last = { code, at: now };
    if (!isStillThere) onCode(code);
  };
}
