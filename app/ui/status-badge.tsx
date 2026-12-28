import { Icon } from "./icon";
import styles from "./status-badge.module.css";

type StatusBadgeProps = { label: string; tone?: "neutral" | "success" };

export function StatusBadge({ label, tone = "neutral" }: StatusBadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {tone === "success" && <Icon name="checkCircle" />}
      {label}
    </span>
  );
}
