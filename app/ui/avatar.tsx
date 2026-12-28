import styles from "./avatar.module.css";

// Decorative: the name always sits beside it, on screen or for screen readers.
export function Avatar({ initials }: { initials: string }) {
  return (
    <span className={styles.avatar} aria-hidden="true">
      {initials}
    </span>
  );
}
