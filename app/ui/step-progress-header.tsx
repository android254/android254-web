import styles from "./step-progress-header.module.css";

type StepProgressHeaderProps = {
  // The first step is 1.
  step: number;
  total: number;
  label: string;
};

export function StepProgressHeader({ step, total, label }: StepProgressHeaderProps) {
  return (
    <label className={styles.header}>
      <span className="overline">{`Step ${step} of ${total} · ${label}`}</span>
      <progress className={styles.bar} value={step} max={total} />
    </label>
  );
}
