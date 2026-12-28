import type { ReactNode } from "react";
import { HowItWorks } from "./how-it-works";
import styles from "./speak-page.module.css";

type SpeakPageProps = {
  apps: ReactNode;
  children: ReactNode;
};

export function SpeakPage({ apps, children }: SpeakPageProps) {
  return (
    <div className={`page ${styles.columns}`}>
      <div className={styles.content}>{children}</div>
      <aside className={styles.aside}>
        <HowItWorks />
        <section className={styles.phone}>
          <h2 className={styles.phoneTitle}>Prefer your phone?</h2>
          <p>Your draft syncs with the Android254 app. Start here, finish on the bus.</p>
          <div className={styles.apps}>{apps}</div>
        </section>
      </aside>
    </div>
  );
}
