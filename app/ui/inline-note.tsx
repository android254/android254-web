import type { ReactNode } from "react";
import { Icon } from "./icon";
import styles from "./inline-note.module.css";

const icons = { info: "info", error: "error", success: "checkCircle" } as const;

type InlineNoteProps = { title: string; tone?: keyof typeof icons; children: ReactNode };

export function InlineNote({ title, tone = "info", children }: InlineNoteProps) {
  return (
    <div className={`${styles.note} ${styles[tone]}`}>
      <Icon name={icons[tone]} />
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        <p className={styles.text}>{children}</p>
      </div>
    </div>
  );
}
