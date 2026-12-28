import styles from "./avatar.module.css";

type AvatarProps = { initials: string; photoUrl: string | null; large?: boolean };

// Decorative: the name always sits beside it, on screen or for screen readers.
// The photo covers the initials, so they show while it loads and when it can't.
export function Avatar({ initials, photoUrl, large = false }: AvatarProps) {
  return (
    <span className={`${styles.avatar} ${large ? styles.large : ""}`} aria-hidden="true">
      {initials}
      {photoUrl && <img src={photoUrl} alt="" referrerPolicy="no-referrer" />}
    </span>
  );
}
