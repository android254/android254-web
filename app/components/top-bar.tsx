import { Link, NavLink } from "react-router";
import { primaryLinks } from "~/lib/navigation";
import { oppositeTheme, type ThemeChoice } from "~/lib/theme";
import { Brand } from "./brand";
import { AndroidApp } from "./get-app";
import { MobileMenu } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";

type TopBarProps = {
  playStoreUrl: string | null;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
};

export function TopBar({ playStoreUrl, theme, onThemeChange }: TopBarProps) {
  const toggle = () =>
    onThemeChange(oppositeTheme(theme, window.matchMedia("(prefers-color-scheme: dark)").matches));

  return (
    <header className="top-bar">
      <div className="page top-bar-content">
        <Brand />
        <nav className="top-nav" aria-label="Primary">
          <ul>
            {primaryLinks.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="top-actions">
          <ThemeToggle onToggle={toggle} />
          <Link className="button button-outlined sign-in" to="/sign-in">
            Sign in
          </Link>
          <div className="top-app">
            <AndroidApp playStoreUrl={playStoreUrl} emphasis="filled" />
          </div>
          <MobileMenu playStoreUrl={playStoreUrl} theme={theme} onThemeChange={onThemeChange} />
        </div>
      </div>
    </header>
  );
}
