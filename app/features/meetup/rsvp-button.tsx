import { useEffect, useId, useRef } from "react";
import { useFetcher } from "react-router";
import { Button, ButtonLink } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { PopoverDialog } from "~/ui/popover-dialog";
import { StatusBadge } from "~/ui/status-badge";
import { eventPath, type MeetupSummary, type Rsvp } from "./meetup";
import styles from "./rsvp-button.module.css";

export type RsvpResult = { done: true } | { problem: "failed" | "closed" };

const problems = {
  failed: "Check your connection and try again.",
  closed: "This event isn’t taking RSVPs any more.",
};

type RsvpButtonProps = {
  meetup: MeetupSummary;
  // Null when signed out, or when it couldn't be loaded.
  rsvp: Rsvp | null;
  signedIn: boolean;
  canCancel?: boolean;
  // From a page that loads again without scripts.
  result?: RsvpResult;
};

// The member's answer, or the button to give one.
export function RsvpButton({ meetup, rsvp, signedIn, canCancel, result }: RsvpButtonProps) {
  const fetcher = useFetcher<RsvpResult>();
  const status = useRef<HTMLDivElement>(null);
  const cancelId = useId();
  const busy = fetcher.state !== "idle";
  const answer = fetcher.data ?? result;
  const path = eventPath(meetup.id);

  // The button that was pressed is gone, so the keyboard and screen readers go to the answer.
  const isDone = !busy && fetcher.data !== undefined && "done" in fetcher.data;
  useEffect(() => {
    if (isDone) status.current?.focus();
  }, [isDone]);

  if (meetup.isCancelled) return <StatusBadge label="Cancelled" />;
  if (meetup.isOver) return null;
  if (rsvp?.status === "organising")
    return <StatusBadge tone="primary" label="You’re organising" />;
  const label = meetup.seatsLeft === 0 ? "Join the waitlist" : "RSVP";
  if (!signedIn) {
    return (
      <ButtonLink to={`/sign-in?${new URLSearchParams({ returnTo: path })}`}>{label}</ButtonLink>
    );
  }

  const problem = !busy && answer && "problem" in answer && (
    <InlineNote tone="error" title="Couldn’t change your RSVP">
      {problems[answer.problem]}
    </InlineNote>
  );
  const hasAnswered = rsvp?.status === "going" || rsvp?.status === "waitlisted";
  return (
    <div className={styles.rsvp} ref={status} tabIndex={-1}>
      {hasAnswered ? (
        <>
          <StatusBadge
            tone={rsvp.status === "going" ? "success" : "neutral"}
            label={
              rsvp.status === "going"
                ? "You’re going"
                : `You’re number ${rsvp.position} on the waitlist`
            }
          />
          {canCancel && (
            <>
              <Button emphasis="text" popoverTarget={cancelId}>
                Cancel RSVP
              </Button>
              <PopoverDialog
                id={cancelId}
                title="Cancel your RSVP?"
                text={
                  rsvp.status === "going"
                    ? "Your seat goes to someone else. You can RSVP again while there are seats."
                    : "You’ll lose your place on the waitlist."
                }
                problem={problem}
              >
                <fetcher.Form method="post" action={path}>
                  <Button emphasis="text" popoverTarget={cancelId}>
                    Keep it
                  </Button>
                  <Button type="submit" name="intent" value="cancel" emphasis="danger" busy={busy}>
                    Cancel RSVP
                  </Button>
                </fetcher.Form>
              </PopoverDialog>
            </>
          )}
        </>
      ) : (
        <>
          <fetcher.Form method="post" action={path}>
            <Button type="submit" name="intent" value="rsvp" busy={busy}>
              {label}
            </Button>
          </fetcher.Form>
          <div role="alert">{problem}</div>
        </>
      )}
    </div>
  );
}
