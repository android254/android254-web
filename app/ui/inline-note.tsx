import type { ReactNode } from "react";
import { Icon } from "./icon";
import styles from "./inline-note.module.css";

export function InlineNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.note}>
      <Icon name="info" />
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        <p className={styles.text}>{children}</p>
      </div>
    </div>
  );
}
