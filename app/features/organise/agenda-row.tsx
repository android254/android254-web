import type { ReactNode } from "react";
import { StatusBadge } from "~/ui/status-badge";
import type { AgendaItem } from "./agenda";
import styles from "./agenda-row.module.css";

type AgendaRowProps = {
  item: Pick<AgendaItem, "title" | "time" | "details" | "isBreak" | "live">;
  // Its buttons, where it can be changed.
  children?: ReactNode;
};

export function AgendaRow({ item, children }: AgendaRowProps) {
  const { title, time, details, isBreak, live } = item;
  return (
    <li className={live ? `${styles.row} ${styles.live}` : styles.row}>
      <p className={styles.time}>{time}</p>
      <div className={styles.content}>
        <h3 className={isBreak ? styles.break : undefined}>{title}</h3>
        {details && <p className={styles.details}>{details}</p>}
        {live && (
          <p className={styles.badge}>
            <StatusBadge
              label={live === "started" ? "Live now" : "Planned for now"}
              tone={live === "started" ? "success" : "neutral"}
            />
          </p>
        )}
        {children}
      </div>
    </li>
  );
}
