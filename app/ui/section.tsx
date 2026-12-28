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
  children: ReactNode;
};

export function Section({ title, action, note, children }: SectionProps) {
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
      </div>
      {children}
    </section>
  );
}
