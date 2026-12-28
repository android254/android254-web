import { useId, type ReactNode } from "react";
import { Icon } from "./icon";
import styles from "./choice-group.module.css";

export type ChoiceGroupProps = {
  label: string;
  overline?: string;
  hint?: string;
  // Shown in place of the hint.
  error?: string;
  required?: boolean;
  disabled?: boolean;
};

type Props = ChoiceGroupProps & { pickOne: boolean; children: ReactNode };

// What OptionCards and Chips share. Use one of those.
export function ChoiceGroup({
  label,
  overline,
  hint,
  error,
  required,
  disabled,
  pickOne,
  children,
}: Props) {
  const messageId = useId();
  const message = error ?? hint;
  return (
    <fieldset
      className={error ? `${styles.group} ${styles.invalid}` : styles.group}
      role={pickOne ? "radiogroup" : undefined}
      disabled={disabled}
      aria-required={(pickOne && required) || undefined}
      aria-invalid={(pickOne && Boolean(error)) || undefined}
      aria-describedby={message ? messageId : undefined}
    >
      <legend className={styles.legend}>
        {overline && <span className={`overline ${styles.overline}`}>{overline}</span>}
        <span className={styles.label}>{label}</span>
      </legend>
      {children}
      {message && (
        <p className={styles.message} id={messageId}>
          {error && <Icon name="error" />}
          {message}
        </p>
      )}
    </fieldset>
  );
}
