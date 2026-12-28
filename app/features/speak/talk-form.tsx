import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Form, useNavigation } from "react-router";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { StepProgressHeader } from "~/ui/step-progress-header";
import type { MemberSearch } from "./panel-fields";
import { StepFields } from "./step-fields";
import { isSent, type PanelInvite, type Talk, type Topic } from "./talk";
import type { TalkAnswers, TalkErrors } from "./talk-answers";
import { useSaveStatus } from "./talk-draft";
import styles from "./talk-form.module.css";
import { stepPath, stepsFor, type TalkStep } from "./talk-steps";

export type Intent =
  | "continue"
  | "save"
  | "back"
  | "cancel"
  | "leave"
  | "discard"
  | "addTakeaway"
  | "addTopic"
  | "search"
  | `go:${string}`
  | `invite:${string}`;
export type Problem =
  | "save"
  | "submit"
  | "closed"
  | "untitled"
  | "signedOut"
  | "panel"
  | "invite"
  | "alreadyInvited"
  | "panelFull"
  | "cannotInvite";

export type TalkFormResult = {
  // What was typed, for a page that loads again without scripts.
  answers?: TalkAnswers;
  errors?: TalkErrors;
  problem?: Problem;
  addedTopic?: Topic;
  search?: MemberSearch;
  // The invite that was just sent.
  invited?: PanelInvite;
};

// The list of steps sits outside the form, and its buttons belong to it.
export const talkFormId = "talk-form";

type TalkFormProps = {
  step: TalkStep;
  talk: Talk;
  topics: readonly Topic[];
  result: TalkFormResult;
};

export function TalkForm({ step, talk, topics, result }: TalkFormProps) {
  const steps = stepsFor(talk.format);
  const index = steps.indexOf(step);
  const sent = isSent(talk);
  const isLast = index === steps.length - 1;
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const problem = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  const hasScripts = useHasScripts();
  const sending = useNavigation().formData?.get("intent");
  const saveStatus = useSaveStatus();
  const isUnsaved = saveStatus === "failed" || saveStatus === "signedOut";
  const isBusy = Boolean(sending) || saveStatus === "saving" || isUnsaved;
  const shownProblem =
    result.problem ?? (isUnsaved ? (saveStatus === "failed" ? "save" : "signedOut") : undefined);

  // Moves the keyboard and screen readers to the first problem, or to the top of a new step.
  useEffect(() => {
    const isNewStep = shownStep.current !== step;
    shownStep.current = step;
    const invalid = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    const field = invalid?.matches("fieldset") ? invalid.querySelector("input") : invalid;
    if (field && result.errors) field.focus();
    else if (isNewStep) heading.current?.focus();
    // The button that sent the invite is gone, so go on to the next search.
    else if (result.invited) form.current?.querySelector<HTMLElement>("[name=member]")?.focus();
    else if (result.addedTopic) {
      form.current
        ?.querySelector<HTMLElement>(`[name=topic][value="${result.addedTopic.id}"]`)
        ?.focus();
    } else if (result.problem) problem.current?.scrollIntoView({ block: "nearest" });
  }, [step, result]);

  return (
    <Form
      className={styles.form}
      id={talkFormId}
      method="post"
      action={stepPath(step.name, talk.id)}
      ref={form}
      // The server's messages are clearer than the browser's.
      noValidate={hasScripts}
      preventScrollReset
      onSubmit={(event) => {
        if (sending) event.preventDefault();
      }}
    >
      <header className={styles.header}>
        <div className={styles.progress}>
          <StepProgressHeader step={index + 1} total={steps.length} label={step.label} />
        </div>
        <h1 className={styles.title} ref={heading} tabIndex={-1}>
          {step.title}
        </h1>
        <p className={styles.subtitle}>{step.subtitle}</p>
      </header>
      {/* Tells the form’s action how to save, when the page has no scripts. */}
      {sent && <input type="hidden" name="isSent" value="true" />}
      <StepFields
        key={step.name}
        step={step.name}
        talk={{ ...talk, ...result.answers }}
        savedRole={talk.ownRole}
        topics={topics}
        errors={result.errors ?? {}}
        search={result.search}
        addedTopic={result.addedTopic}
      />
      <div className={styles.problem} role="alert" ref={problem}>
        {shownProblem && problems[shownProblem]}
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
          {saveStatus === "changed" && !sending && "Changes not saved yet"}
          {saveStatus === "saving" && !sending && "Saving…"}
          {(result.invited || saveStatus === "saved") && !isBusy && (
            <>
              <Icon name="check" />
              {result.invited ? `Invited ${result.invited.member.displayName}` : "Draft saved"}
            </>
          )}
        </p>
        {sent ? (
          !isLast && (
            <IntentButton intent="continue" emphasis="outlined" sending={sending}>
              Next
            </IntentButton>
          )
        ) : (
          <IntentButton intent="save" emphasis="outlined" sending={sending}>
            Save draft
          </IntentButton>
        )}
        <div className={styles.main}>
          {sent ? (
            <IntentButton intent="save" emphasis="filled" sending={sending}>
              Save changes
            </IntentButton>
          ) : (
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
          )}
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
    <InlineNote tone="error" title="Couldn’t save your talk">
      Your answers are still here. Check your connection and try again.
    </InlineNote>
  ),
  submit: (
    <InlineNote tone="error" title="Couldn’t submit your talk">
      It’s saved as a draft. Try again in a few minutes.
    </InlineNote>
  ),
  closed: (
    <InlineNote tone="error" title="This talk can’t be changed any more">
      The organisers have decided on it, or stopped taking changes.
    </InlineNote>
  ),
  untitled: (
    <InlineNote tone="error" title="Add a title to keep this talk">
      Or{" "}
      <button className={styles.discard} type="submit" name="intent" value="discard" formNoValidate>
        leave without saving
      </button>
      .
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
    <InlineNote tone="error" title="Panel needs a moderator and 2 to 4 invited speakers">
      Exactly one person moderates, and it can be you.
    </InlineNote>
  ),
  invite: (
    <InlineNote tone="error" title="Invite not sent">
      Check your connection, then try again.
    </InlineNote>
  ),
  alreadyInvited: (
    <InlineNote tone="error" title="Already invited">
      This member has an invite to your panel.
    </InlineNote>
  ),
  panelFull: (
    <InlineNote tone="error" title="Your panel has no room for this invite">
      A panel takes one moderator and at most 4 invited speakers.
    </InlineNote>
  ),
  cannotInvite: (
    <InlineNote tone="error" title="You can’t invite this member">
      Search for someone else.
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
