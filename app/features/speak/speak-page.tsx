import type { ReactNode } from "react";
import { useNavigation } from "react-router";
import { BackButton } from "~/ui/back-link";
import styles from "./speak-page.module.css";
import { isSent, type Talk } from "./talk";
import { isStepDone } from "./talk-answers";
import { talkFormId } from "./talk-form";
import { TalkStages } from "./talk-stages";
import { stepsFor, type StepName } from "./talk-steps";

type SpeakPageProps = { step: StepName; talk: Talk; children: ReactNode };

export function SpeakPage({ step, talk, children }: SpeakPageProps) {
  const sending = useNavigation().formData?.get("intent");
  const steps = stepsFor(talk.format);
  const current = steps.findIndex(({ name }) => name === step);
  const sent = isSent(talk);

  const isLast = current === steps.length - 1;
  const leaveIntent = sent ? "cancel" : "leave";
  const enterIntent = step === "panel" ? "search" : sent && isLast ? "save" : "continue";

  const stages = steps.map(({ name, label, hint }, index) => {
    // Nothing is required in the last steps, so they're done once they're behind you.
    const isBehind = index < current || sent;
    const done = index !== current && isStepDone(name, talk) && (isBehind || name === "content");
    const intent = `go:${name}`;
    const control = index !== current && (
      // Part of the form, so moving to another step keeps what was typed.
      <button
        type="submit"
        form={talkFormId}
        name="intent"
        value={intent}
        formNoValidate
        aria-disabled={sending === intent || undefined}
      >
        {label}
      </button>
    );
    return { name: label, text: hint, done, control };
  });

  return (
    <div className={styles.columns}>
      {/* Pressing Enter in a field uses the form’s first submit button, so this comes before the
          others. */}
      <button type="submit" form={talkFormId} name="intent" value={enterIntent} hidden />
      <div className={styles.back}>
        <BackButton
          form={talkFormId}
          name="intent"
          value={leaveIntent}
          busy={sending === leaveIntent}
        >
          {sent ? (
            "Cancel editing"
          ) : (
            <>
              <span className="visually-hidden">Save and go to</span> My talks
            </>
          )}
        </BackButton>
      </div>
      <aside className={styles.aside}>
        <p className={styles.heading}>{sent ? "Edit your talk" : "Submit a talk"}</p>
        <nav aria-label="Steps">
          <TalkStages stages={stages} current={current} rowOnSmallScreens />
        </nav>
        <p className={styles.note}>
          {sent
            ? "Reviewers see your changes once you save them."
            : "Your draft saves as you go. The call is open all year, so there’s no rush."}
        </p>
      </aside>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
