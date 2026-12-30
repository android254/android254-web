import type { ReactNode } from "react";
import styles from "./popover-dialog.module.css";

type PopoverDialogProps = {
  // A button with this as its `popoverTarget` opens and closes it.
  id: string;
  title: string;
  text: ReactNode;
  // Below the text, such as what will be sent.
  detail?: ReactNode;
  // The form with its buttons.
  children: ReactNode;
  problem?: ReactNode;
};

// The browser opens and closes the popover itself, so this works before scripts load.
export function PopoverDialog({ id, title, text, detail, children, problem }: PopoverDialogProps) {
  return (
    <div
      className={styles.dialog}
      id={id}
      popover="auto"
      role="dialog"
      aria-labelledby={`${id}-title`}
    >
      <h3 className={styles.title} id={`${id}-title`}>
        {title}
      </h3>
      <p>{text}</p>
      {detail && <div className={styles.detail}>{detail}</div>}
      <div className={styles.actions}>{children}</div>
      <div role="alert">{problem}</div>
    </div>
  );
}
