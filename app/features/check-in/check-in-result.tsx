import { initialsOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { Icon } from "~/ui/icon";
import type { CheckInAnswer, CheckInProblem, Outcome } from "./check-in";
import styles from "./check-in-result.module.css";

const problems: Record<CheckInProblem, { title: string; text: string }> = {
  failed: { title: "Couldn’t reach us", text: "Check your connection and try again." },
  signedOut: { title: "You’re signed out", text: "Sign in again to check people in." },
  refused: {
    title: "You can’t check people in here",
    text: "Only organisers can, at a published meetup in person.",
  },
  notATicket: {
    title: "This isn’t an Android254 ticket",
    text: "Scan the QR code on the person’s ticket.",
  },
  nothingToUndo: { title: "Nothing to undo", text: "Nobody is checked in." },
};

type Shown = {
  tone: "good" | "warning" | "bad";
  label: string;
  name: string;
  text?: string;
  photoUrl?: string | null;
};

function describe(outcome: Outcome): Shown {
  switch (outcome.type) {
    case "checkedIn":
      return {
        tone: "good",
        label: `Checked in · ${outcome.time}`,
        ...outcome,
        text: outcome.entry,
      };
    case "alreadyIn":
      return {
        tone: "warning",
        label: `Already checked in · ${outcome.time}`,
        ...outcome,
        text: "Check their ID if this looks wrong.",
      };
    case "notOnList":
      return {
        tone: "bad",
        label: "Not on the RSVP list",
        name: "Unknown ticket",
        text: "This code isn’t for this meetup.",
      };
    case "undone":
      return { tone: "warning", label: "Check-in undone", name: outcome.name };
  }
}

const icons = { good: "checkCircle", warning: "info", bad: "error" } as const;

// Big enough to read at a glance, as not every phone can vibrate.
export function CheckInResult({ answer: { outcome, problem } }: { answer: CheckInAnswer }) {
  if (!outcome) {
    const { title, text } = problems[problem ?? "failed"];
    return <Panel tone="bad" label="Not checked in" name={title} text={text} />;
  }
  return <Panel {...describe(outcome)} />;
}

function Panel({ tone, label, name, text, photoUrl }: Shown) {
  return (
    <div className={`${styles.result} ${styles[tone]}`}>
      <p className={styles.label}>
        <Icon name={icons[tone]} />
        {label}
      </p>
      {photoUrl !== undefined && (
        <Avatar initials={initialsOf(name)} photoUrl={photoUrl} size="extraLarge" />
      )}
      <p className={styles.name}>{name}</p>
      {text && <p>{text}</p>}
    </div>
  );
}
