import { Icon } from "~/ui/icon";
import styles from "./how-it-works.module.css";
import { stages } from "./stages";

// `current` is the stage a talk has reached. The first is 0.
export function HowItWorks({ current = 0 }: { current?: number }) {
  return (
    <section className={styles.panel} aria-labelledby="how-it-works">
      <h2 className="overline" id="how-it-works">
        How it works
      </h2>
      <ol className={styles.stages}>
        {stages.map(({ title, text }, index) => (
          <li key={title} aria-current={index === current ? "step" : undefined}>
            <span
              className={`${styles.number} ${index < current ? styles.done : ""}`}
              aria-hidden="true"
            >
              {index < current ? <Icon name="check" /> : index + 1}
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
