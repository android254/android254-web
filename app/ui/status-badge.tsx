import { Icon } from "./icon";
import styles from "./status-badge.module.css";

type StatusBadgeProps = { label: string; tone?: "neutral" | "primary" };

export function StatusBadge({ label, tone = "neutral" }: StatusBadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {tone === "primary" && <Icon name="bolt" />}
      {label}
    </span>
  );
}
