import { useEffect, useRef } from "react";
import { useFetcher } from "react-router";
import { firstNameOf } from "~/core/viewer";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { Section } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { memberPath, type MemberDetails } from "./members";
import styles from "./member-page.module.css";

export type MentorResult = { done: true } | { problem: "failed" | "closed" };

const problems = {
  failed: "Check your connection and try again.",
  closed: "They aren’t taking mentees right now.",
};

type AskToMentorProps = { member: MemberDetails; hasAsked: boolean; result?: MentorResult };

export function AskToMentor({ member, hasAsked, result }: AskToMentorProps) {
  const fetcher = useFetcher<MentorResult>();
  const status = useRef<HTMLDivElement>(null);
  const isBusy = fetcher.state !== "idle";
  const answer = fetcher.data ?? result;
  const isDone = !isBusy && answer !== undefined && "done" in answer;
  const firstName = firstNameOf(member.name);

  // The button that was pressed is gone, so the keyboard and screen readers go to the answer.
  useEffect(() => {
    if (isDone) status.current?.focus();
  }, [isDone]);

  return (
    <Section title="Mentors first-time speakers">
      <div className={styles.ask} ref={status} tabIndex={-1}>
        {hasAsked || isDone ? (
          <>
            <StatusBadge label="You’ve asked" tone="success" />
            <p className={styles.quiet}>{`You’ve asked ${firstName} to mentor you.`}</p>
          </>
        ) : (
          <>
            <p className={styles.quiet}>
              {`New to speaking? Ask ${firstName} to help you with your talk.`}
            </p>
            <fetcher.Form method="post" action={memberPath(member.id)}>
              <Button type="submit" emphasis="tonal" busy={isBusy}>
                {`Ask ${firstName} to mentor you`}
              </Button>
            </fetcher.Form>
          </>
        )}
        <div role="alert">
          {!isBusy && answer && "problem" in answer && (
            <InlineNote tone="error" title="Couldn’t send your request">
              {problems[answer.problem]}
            </InlineNote>
          )}
        </div>
      </div>
    </Section>
  );
}
