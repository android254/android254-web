import { NavLink } from "react-router";
import { oppositeTheme, type ThemeChoice } from "~/core/theme";
import { Brand } from "~/ui/brand";
import { ButtonLink } from "~/ui/button";
import { AndroidApp } from "./get-app";
import { MobileMenu } from "./mobile-menu";
import { primaryLinks } from "./navigation";
import { ThemeToggle } from "./theme-toggle";
import styles from "./top-bar.module.css";

type TopBarProps = {
  playStoreUrl: string | null;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
};

export function TopBar({ playStoreUrl, theme, onThemeChange }: TopBarProps) {
  const toggle = () =>
    onThemeChange(oppositeTheme(theme, window.matchMedia("(prefers-color-scheme: dark)").matches));

  return (
    <header className={styles.bar}>
      <div className={`page ${styles.content}`}>
        <Brand compact />
        <nav className={styles.nav} aria-label="Primary">
          <ul>
            {primaryLinks.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.actions}>
          <ThemeToggle onToggle={toggle} />
          <div className={styles.wideOnly}>
            <ButtonLink to="/sign-in" emphasis="outlined">
              Sign in
            </ButtonLink>
          </div>
          <div className={styles.wideOnly}>
            <AndroidApp playStoreUrl={playStoreUrl} emphasis="filled" />
          </div>
          <MobileMenu playStoreUrl={playStoreUrl} theme={theme} onThemeChange={onThemeChange} />
        </div>
      </div>
    </header>
  );
}
