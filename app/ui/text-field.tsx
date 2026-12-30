import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icon";
import styles from "./text-field.module.css";

type TextFieldProps = {
  name: string;
  label: string;
  type?: "text" | "email" | "url" | "date" | "time" | "number";
  // The earliest date, or the smallest number.
  min?: string;
  multiline?: boolean;
  required?: boolean;
  disabled?: boolean;
  defaultValue?: string;
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
  hint?: string;
  // Shown in place of the hint.
  error?: string;
  // In place of sending the form.
  onEnter?: () => void;
};

export function TextField({
  name,
  label,
  type = "text",
  min,
  multiline = false,
  required = false,
  disabled = false,
  defaultValue = "",
  placeholder,
  autoComplete,
  maxLength,
  hint,
  error,
  onEnter,
}: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const counterId = `${id}-counter`;
  const input = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [length, setLength] = useState(defaultValue.length);
  const message = error ?? hint;

  // Counts what was typed before the scripts loaded.
  useEffect(() => {
    if (input.current) setLength(input.current.value.length);
  }, []);

  const shared = {
    ref: input,
    id,
    name,
    className: styles.input,
    required,
    disabled,
    defaultValue,
    placeholder,
    autoComplete,
    maxLength,
    "aria-invalid": error ? true : undefined,
    "aria-describedby":
      [message && messageId, maxLength && counterId].filter(Boolean).join(" ") || undefined,
    onChange: (event: { target: { value: string } }) => setLength(event.target.value.length),
  };

  return (
    <div className={`${styles.field} ${error ? styles.invalid : ""}`}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {required && " (required)"}
      </label>
      <div className={styles.box}>
        {multiline ? (
          <textarea {...shared} rows={4} />
        ) : (
          <input
            {...shared}
            type={type}
            min={min}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || !onEnter) return;
              event.preventDefault();
              onEnter();
            }}
          />
        )}
        {error && <Icon name="error" />}
      </div>
      {(message || maxLength) && (
        <div className={styles.below}>
          {message && (
            <p className={styles.message} id={messageId}>
              {message}
            </p>
          )}
          {maxLength && (
            <p className={styles.counter} id={counterId}>
              <span aria-hidden="true">
                {length}/{maxLength}
              </span>
              <span className="visually-hidden">
                {length} of {maxLength} characters
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
