import type { ReactNode } from "react";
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

type SubmitButtonProps = { emphasis?: Emphasis; children: ReactNode };

export function SubmitButton({ emphasis = "filled", children }: SubmitButtonProps) {
  return (
    <button type="submit" className={`${styles.button} ${styles[emphasis]}`}>
      {children}
    </button>
  );
}
