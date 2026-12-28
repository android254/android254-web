import type { ReactNode } from "react";
import { developerCount, foundedYear } from "./details";
import styles from "./about-hero.module.css";

export function AboutHero({ actions }: { actions: ReactNode }) {
  return (
    <section className={styles.hero}>
      <div className="page">
        <div className={styles.content}>
          <p className="overline">Android254 · Since {foundedYear}</p>
          <h1 className="display">East Africa&rsquo;s home for Android and Kotlin developers</h1>
          <p className={styles.text}>
            We&rsquo;re a volunteer-run community of {developerCount} developers. Free monthly
            meetups, hands-on workshops and DevFest, so you can learn from the people building the
            region&rsquo;s apps, and take the stage yourself.
          </p>
          <div className={styles.actions}>{actions}</div>
        </div>
      </div>
    </section>
  );
}
