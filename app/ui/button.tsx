import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router";
import styles from "./button.module.css";

type Emphasis = "filled" | "outlined";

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
  emphasis?: Emphasis;
  disabled?: boolean;
  busy?: boolean;
  onClick?: () => void;
  children: ReactNode;
};

export function Button({
  type = "button",
  emphasis = "filled",
  disabled = false,
  busy = false,
  onClick,
  children,
}: ButtonProps) {
  // A disabled button loses keyboard focus, so a busy one only ignores presses. Pressing Enter in
  // a field also clicks the submit button, so this stops a second submit from there too.
  const press = (event: MouseEvent) => {
    if (busy) event.preventDefault();
    else onClick?.();
  };
  return (
    <>
      <button
        type={type}
        className={`${styles.button} ${styles[emphasis]}`}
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
