import { Form, useNavigation } from "react-router";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import styles from "./delete-talk.module.css";
import { isSent, type Talk } from "./talk";
import { talkPath } from "./talk-steps";

export type DeleteProblem = "failed" | "accepted" | "signedOut";

const problems: Record<DeleteProblem, string> = {
  failed: "Check your connection and try again.",
  accepted: "It was accepted, so it’s on the programme.",
  signedOut: "You’re signed out. Sign in and try again.",
};

// The browser opens and closes the popover itself, so this works before scripts load.
export function DeleteTalk({ talk, problem }: { talk: Talk; problem?: DeleteProblem }) {
  const isDeleting = useNavigation().formData?.get("intent") === "delete";
  const id = `delete-${talk.id}`;
  return (
    <>
      <Button emphasis="text" popoverTarget={id}>
        Delete
      </Button>
      <div
        className={styles.dialog}
        id={id}
        popover="auto"
        role="dialog"
        aria-labelledby={`${id}-title`}
      >
        <h3 className={styles.title} id={`${id}-title`}>
          Delete this talk?
        </h3>
        <p>
          <strong>{talk.title || "Untitled talk"}</strong> will be gone for good
          {isSent(talk) && ", and reviewers won’t see it any more"}.
        </p>
        <Form className={styles.actions} method="post" action={talkPath(talk.id)}>
          <Button emphasis="text" popoverTarget={id}>
            Keep it
          </Button>
          <Button type="submit" name="intent" value="delete" emphasis="danger" busy={isDeleting}>
            Delete talk
          </Button>
        </Form>
        <div role="alert">
          {problem && !isDeleting && (
            <InlineNote tone="error" title="Couldn’t delete your talk">
              {problems[problem]}
            </InlineNote>
          )}
        </div>
      </div>
    </>
  );
}
