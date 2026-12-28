import type { ReactNode } from "react";
import { ButtonLink } from "./button";
import styles from "./section.module.css";

export function Sections({ children }: { children: ReactNode }) {
  return <div className={styles.sections}>{children}</div>;
}

type SectionProps = {
  title: string;
  action?: { to: string; label: string };
  note?: string;
  // In place of a link, such as a form.
  control?: ReactNode;
  children: ReactNode;
};

export function Section({ title, action, note, control, children }: SectionProps) {
  return (
    <section>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {note && <span className={styles.note}>{note}</span>}
        {action && (
          <div className={styles.action}>
            <ButtonLink to={action.to} emphasis="text">
              {action.label}
            </ButtonLink>
          </div>
        )}
        {control && <div className={styles.action}>{control}</div>}
      </div>
      {children}
    </section>
  );
}
