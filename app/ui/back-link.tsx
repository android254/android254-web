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
