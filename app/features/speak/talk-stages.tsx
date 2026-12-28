import { Icon } from "~/ui/icon";
import type { Progress } from "./talk-progress";
import styles from "./talk-stages.module.css";

type TalkStagesProps = Pick<Progress, "stages" | "current"> & {
  // Side by side where they fit, instead of one below the other.
  across?: boolean;
  // One row with only the names, where the names fit. Its parent has to be a container.
  rowOnSmallScreens?: boolean;
};

export function TalkStages({
  stages,
  current,
  across = false,
  rowOnSmallScreens = false,
}: TalkStagesProps) {
  return (
    <ol
      className={`${styles.stages} ${across ? styles.across : ""} ${rowOnSmallScreens ? styles.row : ""}`}
    >
      {stages.map(({ name, text, control, done }, index) => {
        const isDone = done ?? index < current;
        return (
          <li
            key={name}
            className={isDone ? styles.done : undefined}
            aria-current={index === current ? "step" : undefined}
          >
            <span className={styles.dot} aria-hidden="true">
              {isDone && <Icon name="check" />}
            </span>
            <div>
              <p className={styles.name}>
                {control || name}
                {isDone && <span className="visually-hidden">, done</span>}
              </p>
              <p className={styles.text}>{text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
