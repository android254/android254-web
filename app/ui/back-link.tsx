import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./back-link.module.css";
import { Icon } from "./icon";

// The text names the page it leads to.
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className={styles.link} to={to}>
      <Icon name="arrowBack" />
      <span className="visually-hidden">Back to </span>
      {children}
    </Link>
  );
}

type BackButtonProps = {
  // The ID of the form it submits.
  form: string;
  name: string;
  value: string;
  busy: boolean;
  children: ReactNode;
};

// For a form that keeps or drops what was typed on the way out.
export function BackButton({ form, name, value, busy, children }: BackButtonProps) {
  return (
    <button
      className={styles.link}
      type="submit"
      form={form}
      name={name}
      value={value}
      formNoValidate
      aria-disabled={busy || undefined}
    >
      {busy ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="arrowBack" />}
      {children}
    </button>
  );
}
