import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router";
import styles from "./button.module.css";

type Emphasis = "filled" | "tonal" | "outlined" | "text";

type ButtonLinkProps = {
  to: string;
  emphasis?: Emphasis;
  onClick?: () => void;
  children: ReactNode;
};

export function ButtonLink({ to, emphasis = "filled", onClick, children }: ButtonLinkProps) {
  return (
    <Link className={`${styles.button} ${styles[emphasis]}`} to={to} onClick={onClick}>
      {children}
    </Link>
  );
}

type ButtonProps = {
  type?: "button" | "submit";
  // Sent with the form, to tell its submit buttons apart.
  name?: string;
  value?: string;
  // Submits without the browser checking the fields first.
  formNoValidate?: boolean;
  emphasis?: Emphasis;
  // For a page with one main action.
  large?: boolean;
  disabled?: boolean;
  busy?: boolean;
  onClick?: (event: MouseEvent) => void;
  children: ReactNode;
};

export function Button({
  type = "button",
  name,
  value,
  formNoValidate,
  emphasis = "filled",
  large = false,
  disabled = false,
  busy = false,
  onClick,
  children,
}: ButtonProps) {
  // A disabled button loses keyboard focus, so a busy one only ignores presses. Pressing Enter in
  // a field also clicks the submit button, so this stops a second submit from there too.
  const press = (event: MouseEvent) => {
    if (busy) event.preventDefault();
    else onClick?.(event);
  };
  return (
    <>
      <button
        type={type}
        name={name}
        value={value}
        formNoValidate={formNoValidate}
        className={`${styles.button} ${styles[emphasis]} ${large ? styles.large : ""}`}
        disabled={disabled}
        aria-disabled={busy || undefined}
        onClick={press}
      >
        {busy && <span className={styles.spinner} aria-hidden="true" />}
        {children}
      </button>
      <span className="visually-hidden" role="status">
        {busy && "Please wait"}
      </span>
    </>
  );
}
