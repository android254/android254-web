import { Icon } from "~/ui/icon";
import { IconButton } from "~/ui/icon-button";
import styles from "./theme-toggle.module.css";

// CSS shows the half that matches the current theme, so the server doesn't need to know the system one.
export function ThemeToggle({ onToggle }: { onToggle: () => void }) {
  return (
    <div className={styles.toggle}>
      <IconButton onClick={onToggle}>
        <span className={styles.whenLight}>
          <Icon name="darkMode" />
          <span className="visually-hidden">Switch to dark theme</span>
        </span>
        <span className={styles.whenDark}>
          <Icon name="lightMode" />
          <span className="visually-hidden">Switch to light theme</span>
        </span>
      </IconButton>
    </div>
  );
}
