import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Form, useNavigation } from "react-router";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { StatusBadge } from "~/ui/status-badge";
import { StepProgressHeader } from "~/ui/step-progress-header";
import { StepFields } from "./step-fields";
import type { Talk, Topic } from "./talk";
import type { TalkAnswers, TalkErrors } from "./talk-answers";
import styles from "./talk-form.module.css";
import { stepPath, talkSteps, type TalkStep } from "./talk-steps";

export type Intent = "continue" | "save" | "back" | "addTakeaway";
export type Problem = "save" | "submit" | "signedOut" | "panel";

export type TalkFormResult = {
  // What was typed, for a page that loads again without scripts.
  answers?: TalkAnswers;
  errors?: TalkErrors;
  problem?: Problem;
  saved?: boolean;
};

type TalkFormProps = {
  step: TalkStep;
  talk: Talk;
  topics: readonly Topic[];
  result: TalkFormResult;
};

export function TalkForm({ step, talk, topics, result }: TalkFormProps) {
  const index = talkSteps.indexOf(step);
  const isLast = index === talkSteps.length - 1;
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const problem = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  const hasScripts = useHasScripts();
  const sending = useNavigation().formData?.get("intent");

  // Moves the keyboard and screen readers to the first problem, or to the top of a new step.
  useEffect(() => {
    const isNewStep = shownStep.current !== step;
    shownStep.current = step;
    const invalid = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    const field = invalid?.matches("fieldset") ? invalid.querySelector("input") : invalid;
    if (field && result.errors) field.focus();
    else if (isNewStep) heading.current?.focus();
    else if (result.problem) problem.current?.scrollIntoView({ block: "nearest" });
  }, [step, result]);

  return (
    <Form
      className={styles.form}
      method="post"
      action={stepPath(step.name, talk.id)}
      ref={form}
      // The server's messages are clearer than the browser's.
      noValidate={hasScripts}
      preventScrollReset
    >
      {/* Pressing Enter in a field uses the first submit button. */}
      <button type="submit" name="intent" value="continue" hidden />
      <header className={styles.header}>
        <StepProgressHeader step={index + 1} total={talkSteps.length} label={step.label} />
        {index === 0 && <StatusBadge label="Open all year" tone="success" />}
        <h1 className={styles.title} ref={heading} tabIndex={-1}>
          {step.title}
        </h1>
        <p className={styles.subtitle}>{step.subtitle}</p>
      </header>
      <StepFields
        key={step.name}
        step={step.name}
        talk={{ ...talk, ...result.answers }}
        topics={topics}
        errors={result.errors ?? {}}
      />
      <div className={styles.problem} role="alert" ref={problem}>
        {result.problem && problems[result.problem]}
      </div>
      <div className={styles.actions}>
        {index > 0 && (
          <div className={styles.back}>
            <IntentButton intent="back" emphasis="text" sending={sending}>
              Back
            </IntentButton>
          </div>
        )}
        <p className={styles.saved} role="status">
          {result.saved && !sending && (
            <>
              <Icon name="check" />
              Draft saved
            </>
          )}
        </p>
        <IntentButton intent="save" emphasis="outlined" sending={sending}>
          Save draft
        </IntentButton>
        <div className={styles.main}>
          <IntentButton intent="continue" emphasis="filled" sending={sending}>
            {isLast ? (
              "Submit talk"
            ) : (
              <>
                Continue
                <Icon name="arrowForward" />
              </>
            )}
          </IntentButton>
        </div>
      </div>
    </Form>
  );
}

type IntentButtonProps = {
  intent: Intent;
  emphasis: "filled" | "outlined" | "text";
  sending: FormDataEntryValue | null | undefined;
  children: ReactNode;
};

function IntentButton({ intent, emphasis, sending, children }: IntentButtonProps) {
  return (
    <Button
      type="submit"
      name="intent"
      value={intent}
      emphasis={emphasis}
      busy={sending === intent}
      formNoValidate={intent !== "continue"}
    >
      {children}
    </Button>
  );
}

const problems: Record<Problem, ReactNode> = {
  save: (
    <InlineNote tone="error" title="Couldn’t save your draft">
      Your answers are still here. Check your connection and try again.
    </InlineNote>
  ),
  submit: (
    <InlineNote tone="error" title="Couldn’t submit your talk">
      It’s saved as a draft. Try again in a few minutes.
    </InlineNote>
  ),
  signedOut: (
    <InlineNote tone="error" title="You’re signed out">
      Your answers are still here.{" "}
      <a href="/sign-in" target="_blank">
        Sign in in a new tab
      </a>
      , then come back and try again.
    </InlineNote>
  ),
  panel: (
    <InlineNote tone="error" title="Your panel isn’t ready to submit">
      It’s saved as a draft. Open it in the Android254 app to invite a moderator and 2 to 4
      panelists, then submit.
    </InlineNote>
  ),
};

const noSubscription = () => () => {};

function useHasScripts() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}
