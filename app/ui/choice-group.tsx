import { useId, type ReactNode } from "react";
import { Icon } from "./icon";
import styles from "./choice-group.module.css";

export type ChoiceGroupProps = {
  label: string;
  // For a page that already has a heading for it.
  hideLabel?: boolean;
  // For a single question, rather than a section of the form.
  small?: boolean;
  overline?: string;
  hint?: string;
  // Shown in place of the hint.
  error?: string;
  required?: boolean;
  disabled?: boolean;
};

type Props = ChoiceGroupProps & { pickOne?: boolean; children: ReactNode };

// A titled group of fields. For a choice, use OptionCards or Chips.
export function ChoiceGroup({
  label,
  hideLabel = false,
  small = false,
  overline,
  hint,
  error,
  required,
  disabled,
  pickOne = false,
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
      <legend className={hideLabel ? "visually-hidden" : styles.legend}>
        {overline && <span className={`overline ${styles.overline}`}>{overline}</span>}
        <span className={small ? styles.smallLabel : styles.label}>{label}</span>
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
