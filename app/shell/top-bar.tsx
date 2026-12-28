import { Link, useLocation } from "react-router";
import { oppositeTheme, type ThemeChoice } from "~/core/theme";
import type { Viewer } from "~/core/viewer";
import { Brand } from "~/ui/brand";
import { ButtonLink } from "~/ui/button";
import { AccountMenu } from "./account-menu";
import { AndroidApp } from "./get-app";
import { MobileMenu } from "./mobile-menu";
import { isCurrent, mainLinks } from "./navigation";
import { NotificationBell } from "./notification-bell";
import { useSignInPath } from "./sign-in-path";
import { ThemeToggle } from "./theme-toggle";
import styles from "./top-bar.module.css";

type TopBarProps = {
  viewer: Viewer | null;
  playStoreUrl: string | null;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
};

export function TopBar({ viewer, playStoreUrl, theme, onThemeChange }: TopBarProps) {
  const { pathname } = useLocation();
  const signInPath = useSignInPath();
  const toggle = () =>
    onThemeChange(oppositeTheme(theme, window.matchMedia("(prefers-color-scheme: dark)").matches));

  return (
    <header className={styles.bar}>
      <div className={`page ${styles.content}`}>
        <Brand compact />
        <nav className={viewer ? `${styles.nav} ${styles.roomy}` : styles.nav} aria-label="Primary">
          <ul>
            {mainLinks(viewer !== null).map((item) => (
              <li key={item.to}>
                <Link to={item.to} aria-current={isCurrent(item, pathname) ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.actions}>
          {!viewer && (
            <div className={styles.mobileSignIn}>
              <ButtonLink to={signInPath} emphasis="text">
                Sign in
              </ButtonLink>
            </div>
          )}
          <div className={styles.wideOnly}>
            <ThemeToggle onToggle={toggle} />
          </div>
          {viewer ? (
            <>
              <NotificationBell unreadCount={viewer.unreadCount} />
              <AccountMenu viewer={viewer} />
            </>
          ) : (
            <>
              <div className={styles.wideOnly}>
                <ButtonLink to={signInPath} emphasis="outlined">
                  Sign in
                </ButtonLink>
              </div>
              <div className={`${styles.wideOnly} ${styles.app}`}>
                <AndroidApp playStoreUrl={playStoreUrl} emphasis="filled" />
              </div>
            </>
          )}
          <MobileMenu
            signedIn={viewer !== null}
            playStoreUrl={playStoreUrl}
            theme={theme}
            onThemeChange={onThemeChange}
          />
        </div>
      </div>
    </header>
  );
}
