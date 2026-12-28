import type { ReactNode } from "react";
import styles from "./marquee.module.css";

// A list shorter than fewestToMove can't fill the page's width, so it stands still.
type MarqueeProps = { label: string; fewestToMove: number; children: ReactNode[] };

export function Marquee({ label, fewestToMove, children }: MarqueeProps) {
  if (children.length < fewestToMove) {
    return (
      <ul className={styles.list} aria-label={label}>
        {children}
      </ul>
    );
  }
  return (
    // Focusing it pauses it, for people who don't use a mouse.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className={styles.window} role="group" aria-label={label} tabIndex={0}>
      <div className={styles.track}>
        <ul className={styles.list}>{children}</ul>
        <ul className={styles.list} aria-hidden="true">
          {children}
        </ul>
      </div>
    </div>
  );
}
