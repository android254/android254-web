import styles from "./status-badge.module.css";

export function StatusBadge({ label }: { label: string }) {
  return <span className={styles.badge}>{label}</span>;
}
