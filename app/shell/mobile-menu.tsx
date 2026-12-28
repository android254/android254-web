import { useRef } from "react";
import { Link, useLocation } from "react-router";
import type { ThemeChoice } from "~/core/theme";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { IconButton } from "~/ui/icon-button";
import { AndroidApp, IosApp } from "./get-app";
import styles from "./mobile-menu.module.css";
import { isCurrent, legalLinks, mainLinks, type NavItem } from "./navigation";
import { useSignInPath } from "./sign-in-path";
import { SignOutButton } from "./sign-out-form";

type MobileMenuProps = {
  signedIn: boolean;
  playStoreUrl: string | null;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
};

export function MobileMenu({ signedIn, playStoreUrl, theme, onThemeChange }: MobileMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const signInPath = useSignInPath();
  const close = () => dialog.current?.close();

  const row = (item: NavItem) => (
    <li key={item.to}>
      <Link
        className={styles.row}
        to={item.to}
        aria-current={isCurrent(item, pathname) ? "page" : undefined}
        onClick={close}
      >
        <Icon name={item.icon} />
        {item.label}
      </Link>
    </li>
  );

  return (
    <>
      <div className={styles.trigger}>
        <IconButton aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
          <Icon name="menu" />
          <span className="visually-hidden">Open menu</span>
        </IconButton>
      </div>
      <dialog ref={dialog} className={styles.menu} aria-labelledby="menu-title">
        <div className={styles.header}>
          <h2 id="menu-title" className="title-large">
            Menu
          </h2>
          <IconButton onClick={close}>
            <Icon name="close" />
            <span className="visually-hidden">Close menu</span>
          </IconButton>
        </div>
        <nav aria-label="Menu">
          <ul>{mainLinks(signedIn).map(row)}</ul>
          <p className={`overline ${styles.group}`}>Legal</p>
          <ul>{legalLinks.map(row)}</ul>
        </nav>
        <label className={styles.row}>
          <Icon name="palette" />
          Theme
          <select
            value={theme}
            onChange={(event) => onThemeChange(event.target.value as ThemeChoice)}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <div className={styles.actions}>
          <AndroidApp playStoreUrl={playStoreUrl} emphasis="filled" />
          <IosApp />
          {signedIn ? (
            <SignOutButton />
          ) : (
            <ButtonLink to={signInPath} emphasis="outlined" onClick={close}>
              Sign in
            </ButtonLink>
          )}
        </div>
      </dialog>
    </>
  );
}
