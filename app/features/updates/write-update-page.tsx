import { useState } from "react";
import { Form, useNavigation } from "react-router";
import { useHasScripts } from "~/core/has-scripts";
import { managePath } from "~/features/organise/organise";
import { BackLink } from "~/ui/back-link";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { PopoverDialog } from "~/ui/popover-dialog";
import { Section } from "~/ui/section";
import { TextField } from "~/ui/text-field";
import { TwoColumns } from "~/ui/two-columns";
import { UpdateList } from "./update-list";
import { UPDATE_MAX, writeUpdatePath, type Update } from "./updates";
import styles from "./write-update-page.module.css";

type Problem = "failed" | "signedOut" | "refused";

export type WriteUpdateResult = {
  // What was sent, for a page that loads again without scripts.
  text?: string;
  draftKey?: string;
  error?: string;
  problem?: Problem;
};

const problems: Record<Problem, string> = {
  failed: "Check your connection and try again. Nobody is told twice.",
  signedOut: "You’re signed out. Sign in and try again.",
  refused: "Updates can’t be sent for this meetup now. It may have ended or been cancelled.",
};

type WriteUpdatePageProps = {
  meetup: { id: string; title: string };
  // Only its own organisers can, until it ends.
  canSend: boolean;
  canRun: boolean;
  audienceCount: number;
  updates: readonly Update[];
  // Sent with the update, so sending it again never tells people twice.
  draftKey: string;
  // How many were told. Null when nothing was just sent.
  notified: number | null;
  result?: WriteUpdateResult;
};

const people = (count: number) => (count === 1 ? "1 person" : `${count} people`);

export function WriteUpdatePage(props: WriteUpdatePageProps) {
  const { meetup, canSend, canRun, updates, notified, result } = props;
  const isSent = notified !== null && !result;
  return (
    <TwoColumns
      notice={
        isSent && (
          <InlineNote title="Update sent" tone="success">
            {notified === 0 ? "Nobody else is going yet." : `Sent to ${people(notified)}.`}
          </InlineNote>
        )
      }
      side={
        <>
          <BackLink to={managePath(meetup.id)}>{meetup.title}</BackLink>
          <header>
            <h1 className={styles.title}>{canSend ? "Write an update" : "Updates"}</h1>
            {canSend && (
              <p className={styles.quiet}>
                It arrives as a notification, and stays on the meetup’s page for people who RSVP
                later.
              </p>
            )}
          </header>
          {!canSend && (
            <InlineNote title="You can’t send updates">
              {canRun
                ? "The meetup has to be published, and not over or cancelled."
                : "Only this meetup’s own organisers can. Edit the meetup and save it to add yourself."}
            </InlineNote>
          )}
        </>
      }
    >
      <div className={styles.main}>
        {canSend && <UpdateForm {...props} />}
        <Section title="Sent updates">
          {updates.length > 0 ? (
            <UpdateList updates={updates} />
          ) : (
            <p className={styles.quiet}>None yet.</p>
          )}
        </Section>
      </div>
    </TwoColumns>
  );
}

const DIALOG = "send-update";
const FORM = "update";

function UpdateForm({ meetup, audienceCount, draftKey, result }: WriteUpdatePageProps) {
  const hasScripts = useHasScripts();
  const isSending = useNavigation().formMethod === "POST";
  const [isEmpty, setIsEmpty] = useState(!result?.text);
  const problem = !isSending && result?.problem && (
    <InlineNote tone="error" title="Couldn’t send it">
      {problems[result.problem]}
    </InlineNote>
  );
  return (
    <div className={styles.form}>
      <Form
        id={FORM}
        method="post"
        action={writeUpdatePath(meetup.id)}
        noValidate
        onInput={(event) => {
          const { target } = event;
          if (target instanceof HTMLTextAreaElement) setIsEmpty(target.value.trim() === "");
        }}
      >
        <input type="hidden" name="draftKey" value={result?.draftKey ?? draftKey} />
        <TextField
          name="text"
          label="Your update"
          multiline
          required
          defaultValue={result?.text}
          placeholder="We’ve moved to Hall B, on the second floor."
          maxLength={UPDATE_MAX}
          error={result?.error}
        />
      </Form>
      <Button popoverTarget={DIALOG} disabled={hasScripts && isEmpty}>
        Send update
      </Button>
      {/* Without scripts the dialog is closed by now. */}
      {!hasScripts && problem}
      <PopoverDialog
        id={DIALOG}
        title="Send this update?"
        text={
          audienceCount === 0
            ? "Nobody else is going yet, so nobody is notified. People who RSVP later can read it on the meetup’s page."
            : `${audienceCount === 1 ? "1 person who’s going gets" : `${audienceCount} people who are going get`} a notification. You can’t edit it or take it back.`
        }
        problem={problem}
      >
        <div>
          <Button emphasis="text" popoverTarget={DIALOG}>
            Not now
          </Button>
          <Button type="submit" form={FORM} busy={isSending}>
            Send it
          </Button>
        </div>
      </PopoverDialog>
    </div>
  );
}
