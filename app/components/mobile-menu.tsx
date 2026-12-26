import { useRef } from "react";
import { Link, NavLink } from "react-router";
import { legalLinks, primaryLinks, type NavItem } from "~/lib/navigation";
import type { ThemeChoice } from "~/lib/theme";
import { AndroidApp, IosApp } from "./get-app";
import { Icon } from "./icon";

type MobileMenuProps = {
  playStoreUrl: string | null;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
};

export function MobileMenu({ playStoreUrl, theme, onThemeChange }: MobileMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  const row = (item: NavItem) => (
    <li key={item.to}>
      <NavLink className="menu-row" to={item.to} onClick={close}>
        <Icon name={item.icon} />
        {item.label}
      </NavLink>
    </li>
  );

  return (
    <>
      <button
        type="button"
        className="icon-button menu-button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Icon name="menu" />
        <span className="visually-hidden">Open menu</span>
      </button>
      <dialog ref={dialog} className="menu" aria-labelledby="menu-title">
        <div className="menu-header">
          <h2 id="menu-title" className="title-large">
            Menu
          </h2>
          <button type="button" className="icon-button" onClick={close}>
            <Icon name="close" />
            <span className="visually-hidden">Close menu</span>
          </button>
        </div>
        <nav aria-label="Menu">
          <ul>{primaryLinks.map(row)}</ul>
          <p className="overline menu-group">Legal</p>
          <ul>{legalLinks.map(row)}</ul>
        </nav>
        <label className="menu-row">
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
        <div className="menu-actions">
          <AndroidApp playStoreUrl={playStoreUrl} emphasis="filled" />
          <IosApp />
          <Link className="button button-outlined" to="/sign-in" onClick={close}>
            Sign in
          </Link>
        </div>
      </dialog>
    </>
  );
}
