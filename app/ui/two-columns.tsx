import type { ReactNode } from "react";
import styles from "./two-columns.module.css";

type TwoColumnsProps = {
  // Above both columns, so it's the first thing people see on a phone too.
  notice?: ReactNode;
  // What the page is about. On wide screens it stays while the rest scrolls.
  side: ReactNode;
  children: ReactNode;
};

export function TwoColumns({ notice, side, children }: TwoColumnsProps) {
  return (
    <div className={styles.columns}>
      {notice && (
        <div className={styles.notice} role="status">
          {notice}
        </div>
      )}
      <div className={styles.side}>{side}</div>
      {children}
    </div>
  );
}
