import type { ReactNode } from "react";
import { HowItWorks } from "./how-it-works";
import styles from "./speak-page.module.css";

type SpeakPageProps = {
  apps: ReactNode;
  // The stage the talk has reached, once it's submitted. Small screens then show the stages too.
  stage?: number;
  children: ReactNode;
};

export function SpeakPage({ apps, stage, children }: SpeakPageProps) {
  return (
    <div className={`page ${styles.columns}`}>
      <div className={styles.content}>{children}</div>
      <aside className={`${styles.aside} ${stage ? styles.reached : ""}`}>
        <HowItWorks current={stage} />
        <section className={styles.phone}>
          <h2 className={styles.phoneTitle}>Prefer your phone?</h2>
          <p>Your draft syncs with the Android254 app. Start here, finish on the bus.</p>
          <div className={styles.apps}>{apps}</div>
        </section>
      </aside>
    </div>
  );
}
