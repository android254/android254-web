import type { Update } from "./updates";
import styles from "./update-list.module.css";

const SHOWN = 3;

// Newest first. The older ones open on request.
export function UpdateList({ updates }: { updates: readonly Update[] }) {
  const older = updates.slice(SHOWN);
  return (
    <>
      <Updates updates={updates.slice(0, SHOWN)} />
      {older.length > 0 && (
        <details className={styles.older}>
          <summary>
            {older.length === 1 ? "1 older update" : `${older.length} older updates`}
          </summary>
          <Updates updates={older} />
        </details>
      )}
    </>
  );
}

const Updates = ({ updates }: { updates: readonly Update[] }) => (
  <ul className={styles.updates}>
    {updates.map(({ id, text, sent }) => (
      <li key={id}>
        <p className="overline">{sent}</p>
        <p className={styles.text}>{text}</p>
      </li>
    ))}
  </ul>
);
