import { useEffect, useRef } from "react";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { StatusBadge } from "~/ui/status-badge";
import { StepProgressHeader } from "~/ui/step-progress-header";
import styles from "./talk-form.module.css";
import { talkSteps, type TalkStep } from "./talk-steps";

export function TalkForm({ step }: { step: TalkStep }) {
  const index = talkSteps.indexOf(step);
  const previous = talkSteps[index - 1];
  const next = talkSteps[index + 1];
  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);

  // Moves the keyboard and screen readers to the top of a new step, but not on the first load.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    heading.current?.focus();
  }, [step]);

  return (
    <div className={styles.form}>
      <header className={styles.header}>
        <StepProgressHeader step={index + 1} total={talkSteps.length} label={step.label} />
        {!previous && <StatusBadge label="Open all year" tone="success" />}
        <h1 className={styles.title} ref={heading} tabIndex={-1}>
          {step.title}
        </h1>
        <p className={styles.subtitle}>{step.subtitle}</p>
      </header>
      <nav className={styles.actions} aria-label="Talk form">
        {previous && (
          <ButtonLink to={previous.path} emphasis="text">
            Back
          </ButtonLink>
        )}
        {next && (
          <div className={styles.main}>
            <ButtonLink to={next.path}>
              Continue
              <Icon name="arrowForward" />
            </ButtonLink>
          </div>
        )}
      </nav>
    </div>
  );
}
