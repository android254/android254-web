import { useEffect, useId, useRef } from "react";
import { Link, useFetcher } from "react-router";
import { firstNameOf } from "~/core/viewer";
import { settingsPath } from "~/features/profile/settings";
import { Button } from "~/ui/button";
import { Chips } from "~/ui/chips";
import { InlineNote } from "~/ui/inline-note";
import { PopoverDialog } from "~/ui/popover-dialog";
import { problemTexts, reportReasons, type MemberResult } from "./connections";
import { memberPath, type MemberDetails } from "./members";
import styles from "./safety-actions.module.css";

type SafetyActionsProps = {
  member: MemberDetails;
  // From a page that loads again without scripts.
  result?: MemberResult;
};

// Blocking leaves the page, because members who are blocked can't be opened.
export function SafetyActions({ member, result }: SafetyActionsProps) {
  const report = useFetcher<MemberResult>();
  const block = useFetcher<MemberResult>();
  const status = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [reportId, blockId] = [`${id}-report`, `${id}-block`];
  const firstName = firstNameOf(member.name);
  const isReporting = report.state !== "idle";
  const isBlocking = block.state !== "idle";
  const reported = isReporting ? undefined : report.data;
  const isReported = (reported ?? resultOf("report", result))?.done === true;

  // The dialog and its button are gone, so the keyboard and screen readers go to the answer.
  useEffect(() => {
    if (isReported) status.current?.focus();
  }, [isReported]);

  const problemIn = (answer?: MemberResult) =>
    answer?.problem && (
      <InlineNote tone="error" title="That didn’t work">
        {problemTexts[answer.problem]}
      </InlineNote>
    );

  return (
    <div className={styles.safety}>
      {isReported && (
        <p ref={status} tabIndex={-1} className={styles.answer}>
          Report sent. Thanks for telling us. If there’s more to say,{" "}
          <Link to="/code-of-conduct#report-a-problem">write to us</Link>.
        </p>
      )}
      <div className={styles.buttons}>
        {!isReported && (
          <Button emphasis="text" popoverTarget={reportId}>
            {`Report ${firstName}`}
          </Button>
        )}
        <Button emphasis="text" popoverTarget={blockId}>
          {`Block ${firstName}`}
        </Button>
      </div>
      {!isReported && (
        <PopoverDialog
          id={reportId}
          title={`Report ${firstName}`}
          text={`The organisers read reports. We don’t tell ${firstName} who sent it.`}
          problem={problemIn(reported)}
        >
          <report.Form method="post" action={memberPath(member.id)}>
            <div className={styles.reasons}>
              <Chips
                label="What’s wrong?"
                small
                name="reason"
                pickOne
                required
                options={reportReasons}
              />
            </div>
            <Button emphasis="text" popoverTarget={reportId}>
              Cancel
            </Button>
            <Button type="submit" name="intent" value="report" busy={isReporting}>
              Send report
            </Button>
          </report.Form>
        </PopoverDialog>
      )}
      <PopoverDialog
        id={blockId}
        title={`Block ${firstName}?`}
        text={`You won’t see each other in Community, and ${firstName} can’t connect with you or send you requests. Any connection or request between you is removed. You can unblock them in Settings.`}
        problem={!isBlocking && problemIn(block.data)}
      >
        <block.Form method="post" action={memberPath(member.id)}>
          <Button emphasis="text" popoverTarget={blockId}>
            Cancel
          </Button>
          <Button type="submit" name="intent" value="block" emphasis="danger" busy={isBlocking}>
            Block
          </Button>
        </block.Form>
      </PopoverDialog>
      <div role="alert">
        {problemIn(
          reported || block.data
            ? undefined
            : (resultOf("report", result) ?? resultOf("block", result)),
        )}
      </div>
    </div>
  );
}

const resultOf = (intent: "report" | "block", result?: MemberResult) =>
  result?.intent === intent ? result : undefined;

// Shown on the page that opens after blocking.
export function BlockedNote() {
  return (
    <InlineNote title="Member blocked">
      You won’t see each other here. You can unblock them in <Link to={settingsPath}>Settings</Link>
      .
    </InlineNote>
  );
}
