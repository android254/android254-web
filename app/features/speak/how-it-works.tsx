import styles from "./how-it-works.module.css";
import { stages } from "./stages";

// Shown beside the form, so the talk is always in the first stage.
export function HowItWorks() {
  return (
    <section className={styles.panel} aria-labelledby="how-it-works">
      <h2 className="overline" id="how-it-works">
        How it works
      </h2>
      <ol className={styles.stages}>
        {stages.map(({ title, text }, index) => (
          <li key={title} aria-current={index === 0 ? "step" : undefined}>
            <span className={styles.number} aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <p className={styles.title}>{title}</p>
              <p className={styles.text}>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
