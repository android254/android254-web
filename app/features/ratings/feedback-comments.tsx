import { useEffect, useRef } from "react";
import { Form, useNavigation } from "react-router";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./feedback-comments.module.css";
import type { CommentStatus, FeedbackComment } from "./ratings";

export type ScreeningResult = {
  commentId?: string;
  problem?: "failed" | "signedOut" | "changed";
};

const statuses: Record<CommentStatus, string> = {
  PENDING: "Waiting for you",
  APPROVED: "Shown to the speaker",
  HIDDEN: "Hidden",
};

const problems: Record<NonNullable<ScreeningResult["problem"]>, string> = {
  failed: "Check your connection and try again.",
  signedOut: "You’re signed out. Sign in and try again.",
  changed: "A comment was changed or removed while you were reading. These are the latest.",
};

type FeedbackCommentsProps = {
  comments: readonly FeedbackComment[];
  result?: ScreeningResult;
};

export function FeedbackComments({ comments, result }: FeedbackCommentsProps) {
  const isSending = useNavigation().formMethod === "POST";
  const problem = isSending ? undefined : result?.problem;
  return (
    <>
      <div className={styles.problem} role="alert">
        {problem && (
          <InlineNote
            tone={problem === "changed" ? "info" : "error"}
            title={problem === "changed" ? "The comments have changed" : "Couldn’t save that"}
          >
            {problems[problem]}
          </InlineNote>
        )}
      </div>
      {comments.length > 0 ? (
        <ul className={styles.comments}>
          {comments.map((comment) => (
            <Comment key={comment.id} comment={comment} />
          ))}
        </ul>
      ) : (
        <p className={styles.none}>No comments yet.</p>
      )}
    </>
  );
}

function Comment({ comment: { id, text, status } }: { comment: FeedbackComment }) {
  const label = useRef<HTMLParagraphElement>(null);
  const shown = useRef(status);

  // The pressed button is gone once it's saved, so the keyboard and screen readers move to the result.
  useEffect(() => {
    if (shown.current !== status) label.current?.focus();
    shown.current = status;
  }, [status]);

  return (
    <li>
      <blockquote className={styles.text}>{text}</blockquote>
      {status && (
        <div className={styles.screening}>
          <p ref={label} tabIndex={-1}>
            <StatusBadge
              label={statuses[status]}
              tone={status === "APPROVED" ? "success" : "neutral"}
            />
          </p>
          <Screen id={id} status={status} />
        </div>
      )}
    </li>
  );
}

function Screen({ id, status }: { id: string; status: CommentStatus }) {
  const sending = useNavigation().formData;
  const isSending = sending?.get("commentId") === id;
  const choices = [
    { value: "APPROVED", label: "Show to speaker", emphasis: "tonal" },
    { value: "HIDDEN", label: "Hide", emphasis: "text" },
  ] as const;
  return (
    <Form
      method="post"
      className={styles.buttons}
      preventScrollReset
      onSubmit={(event) => {
        if (sending) event.preventDefault();
      }}
    >
      <input type="hidden" name="commentId" value={id} />
      {choices
        .filter(({ value }) => value !== status)
        .map(({ value, label, emphasis }) => (
          <Button
            key={value}
            type="submit"
            name="status"
            value={value}
            emphasis={emphasis}
            busy={isSending && sending?.get("status") === value}
          >
            {label}
          </Button>
        ))}
    </Form>
  );
}
