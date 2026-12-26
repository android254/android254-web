import { Icon } from "./icon";

// CSS shows the half that matches the current theme, so the server doesn't need to know the system one.
export function ThemeToggle({ onToggle }: { onToggle: () => void }) {
  return (
    <button type="button" className="icon-button theme-toggle" onClick={onToggle}>
      <span className="when-light">
        <Icon name="darkMode" />
        <span className="visually-hidden">Switch to dark theme</span>
      </span>
      <span className="when-dark">
        <Icon name="lightMode" />
        <span className="visually-hidden">Switch to light theme</span>
      </span>
    </button>
  );
}
