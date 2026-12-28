import { useNavigation } from "react-router";
import styles from "./navigation-progress.module.css";

// Shows that a pressed link is working while the next page loads.
export function NavigationProgress() {
  const loading = useNavigation().state !== "idle";
  return (
    <>
      {loading && <div className={styles.bar} aria-hidden="true" />}
      <span className="visually-hidden" role="status">
        {loading && "Loading"}
      </span>
    </>
  );
}
