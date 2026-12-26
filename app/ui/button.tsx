import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./button.module.css";

type ButtonLinkProps = {
  to: string;
  emphasis?: "filled" | "outlined";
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
