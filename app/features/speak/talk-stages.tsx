import { Icon } from "~/ui/icon";
import type { Progress } from "./talk-progress";
import styles from "./talk-stages.module.css";

type TalkStagesProps = Pick<Progress, "stages" | "current"> & {
  // Side by side where they fit, instead of one below the other.
  across?: boolean;
};

export function TalkStages({ stages, current, across = false }: TalkStagesProps) {
  return (
    <ol className={`${styles.stages} ${across ? styles.across : ""}`}>
      {stages.map(({ name, text }, index) => (
        <li
          key={name}
          className={index < current ? styles.done : undefined}
          aria-current={index === current ? "step" : undefined}
        >
          <span className={styles.dot} aria-hidden="true">
            {index < current && <Icon name="check" />}
          </span>
          <div>
            <p className={styles.name}>
              {name}
              {index < current && <span className="visually-hidden">, done</span>}
            </p>
            <p className={styles.text}>{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// The same stages as a small bar. The words beside it say what it shows.
export function StageBar({ stages, current }: Pick<Progress, "stages" | "current">) {
  return (
    <span className={styles.bar} aria-hidden="true">
      {stages.map(({ name }, index) => (
        <span key={name} className={index <= current ? styles.reached : undefined} />
      ))}
    </span>
  );
}
