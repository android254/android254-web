import type { ReactNode } from "react";
import { Icon } from "./icon";
import styles from "./inline-note.module.css";

type InlineNoteProps = { title: string; tone?: "info" | "error"; children: ReactNode };

export function InlineNote({ title, tone = "info", children }: InlineNoteProps) {
  return (
    <div className={`${styles.note} ${styles[tone]}`}>
      <Icon name={tone} />
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        <p className={styles.text}>{children}</p>
      </div>
    </div>
  );
}
