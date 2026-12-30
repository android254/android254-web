import { useState, type MouseEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigation } from "react-router";
import styles from "./button.module.css";

type Emphasis = "filled" | "tonal" | "outlined" | "text" | "danger";

type ButtonLinkProps = {
  to: string;
  emphasis?: Emphasis;
  onClick?: () => void;
  children: ReactNode;
};

export function ButtonLink({ to, emphasis = "filled", onClick, children }: ButtonLinkProps) {
  const { key } = useLocation();
  const [pressedOn, setPressedOn] = useState<string>();
  const loading = useNavigation().state !== "idle";
  const busy = loading && pressedOn === key;

  const press = (event: MouseEvent) => {
    if (busy) {
      event.preventDefault();
      return;
    }
    setPressedOn(key);
    onClick?.();
  };
  return (
    <Link
      className={`${styles.button} ${styles[emphasis]}`}
      to={to}
      aria-disabled={busy || undefined}
      onClick={press}
    >
      {busy && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </Link>
  );
}

type ButtonProps = {
  type?: "button" | "submit";
  // Sent with the form, to tell its submit buttons apart.
  name?: string;
  value?: string;
  // The ID of the form it submits, when it's outside it.
  form?: string;
  // Submits without the browser checking the fields first.
  formNoValidate?: boolean;
  emphasis?: Emphasis;
  // For a page with one main action.
  large?: boolean;
  disabled?: boolean;
  busy?: boolean;
  // The ID of the popover it opens or closes.
  popoverTarget?: string;
  onClick?: (event: MouseEvent) => void;
  children: ReactNode;
};

export function Button({
  type = "button",
  name,
  value,
  form,
  formNoValidate,
  emphasis = "filled",
  large = false,
  disabled = false,
  busy = false,
  popoverTarget,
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
        form={form}
        formNoValidate={formNoValidate}
        className={`${styles.button} ${styles[emphasis]} ${large ? styles.large : ""}`}
        disabled={disabled}
        popoverTarget={popoverTarget}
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
