import { useEffect, useId, useRef, type ReactNode } from "react";
import { useFetcher } from "react-router";
import { firstNameOf } from "~/core/viewer";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { PopoverDialog } from "~/ui/popover-dialog";
import { StatusBadge } from "~/ui/status-badge";
import { TextField } from "~/ui/text-field";
import styles from "./connection-actions.module.css";
import {
  NOTE_MAX,
  problemTexts,
  type Connection,
  type MemberIntent,
  type MemberResult,
} from "./connections";
import { memberPath, type MemberDetails } from "./members";

// What the dialog in each state does. "received" has no dialog.
const dialogIntents: Partial<Record<Connection["type"], MemberIntent>> = {
  none: "connect",
  sent: "withdraw",
  connected: "remove",
};

type ConnectionActionsProps = {
  member: MemberDetails;
  // Null when it couldn't be loaded.
  connection: Connection | null;
  // From a page that loads again without scripts.
  result?: MemberResult;
};

// What there is between the viewer and the member, and what the viewer can do about it.
export function ConnectionActions({ member, connection, result }: ConnectionActionsProps) {
  const fetcher = useFetcher<MemberResult>();
  const status = useRef<HTMLDivElement>(null);
  const dialogId = useId();
  const isBusy = fetcher.state !== "idle";
  const sending = isBusy ? fetcher.formData?.get("intent") : undefined;
  const answer = isBusy ? undefined : (fetcher.data ?? result);
  const isDone = answer?.done === true;
  const firstName = firstNameOf(member.name);

  // The button that was pressed is gone, so the keyboard and screen readers go to the answer.
  useEffect(() => {
    if (isDone) status.current?.focus();
  }, [isDone]);

  if (!connection) return <p className={styles.quiet}>Couldn’t load your connection.</p>;

  const problem = answer?.problem && answer.intent !== "mentor" && (
    <InlineNote tone="error" title="That didn’t work">
      {problemTexts[answer.problem]}
    </InlineNote>
  );
  // The dialog is closed after the page loads again, or when its question is out of date.
  const isInDialog = fetcher.data && answer?.intent === dialogIntents[connection.type];

  const submit = (intent: MemberIntent, label: string, emphasis?: "text" | "danger") => (
    <Button
      type="submit"
      name="intent"
      value={intent}
      emphasis={emphasis}
      busy={sending === intent}
      disabled={isBusy && sending !== intent}
    >
      {label}
    </Button>
  );
  const send = (children: ReactNode) => (
    <fetcher.Form method="post" action={memberPath(member.id)}>
      {children}
    </fetcher.Form>
  );
  // The key closes it when the state changes, because each state has its own.
  const dialog = (title: string, text: string, keep: string, children: ReactNode) => (
    <PopoverDialog
      key={connection.type}
      id={dialogId}
      title={title}
      text={text}
      problem={isInDialog && problem}
    >
      {send(
        <>
          {connection.type === "none" && (
            <div className={styles.field}>
              <TextField
                name="note"
                label={isCollaborator(member) ? "Your idea (optional)" : "Add a note (optional)"}
                placeholder={
                  isCollaborator(member)
                    ? "Such as: I’m building a KMP library, and could use help with iOS."
                    : "Such as: I liked your talk on coroutines. Can we compare notes?"
                }
                hint={`Only ${firstName} sees this.`}
                multiline
                maxLength={NOTE_MAX}
              />
            </div>
          )}
          <Button emphasis="text" popoverTarget={dialogId}>
            {keep}
          </Button>
          {children}
        </>,
      )}
    </PopoverDialog>
  );

  return (
    <div className={styles.connection} ref={status} tabIndex={-1}>
      {connection.type === "connected" && (
        <>
          <div className={styles.row}>
            <StatusBadge label="Connected" tone="success" />
            <Button emphasis="text" popoverTarget={dialogId}>
              Remove
            </Button>
          </div>
          {dialog(
            "Remove connection?",
            `You and ${firstName} will no longer see each other in your connections. You can connect again any time.`,
            "Keep it",
            submit("remove", "Remove", "danger"),
          )}
        </>
      )}
      {connection.type === "sent" && (
        <>
          <div className={styles.row}>
            <StatusBadge label="Request sent" />
            <Button emphasis="text" popoverTarget={dialogId}>
              Withdraw
            </Button>
          </div>
          {dialog(
            "Withdraw request?",
            `Your request will be removed. ${firstName} may already have seen it.`,
            "Keep request",
            submit("withdraw", "Withdraw", "danger"),
          )}
        </>
      )}
      {connection.type === "received" && (
        <>
          <p className={styles.wants}>{`${firstName} wants to connect`}</p>
          {connection.note && <blockquote className={styles.note}>{connection.note}</blockquote>}
          {send(
            <div className={styles.row}>
              {submit("accept", "Accept")}
              {submit("ignore", "Ignore", "text")}
            </div>,
          )}
          <p className={styles.quiet}>Ignoring is private: they won’t be told.</p>
        </>
      )}
      {connection.type === "none" &&
        (isDone && answer?.intent === "ignore" ? (
          <>
            <p className={styles.quiet}>{`You ignored ${firstName}’s request.`}</p>
            {send(submit("restore", "Undo", "text"))}
          </>
        ) : (
          <>
            {isCollaborator(member) && (
              <p className={styles.quiet}>
                {`Have something to build together? Connect, and tell ${firstName} your idea.`}
              </p>
            )}
            <Button popoverTarget={dialogId}>Connect</Button>
            {dialog(
              `Connect with ${firstName}`,
              `${firstName} gets a notification, and can accept or ignore your request.`,
              "Cancel",
              submit("connect", "Send request"),
            )}
          </>
        ))}
      <div role="alert">{!isInDialog && problem}</div>
    </div>
  );
}

const isCollaborator = ({ tags }: MemberDetails) => tags.some(({ id }) => id === "collaborate");
