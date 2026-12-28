import { use } from "react";
import type { ThemeChoice } from "~/core/theme";
import { ThemeContext } from "~/core/theme-context";
import { Chips } from "~/ui/chips";
import styles from "./theme-picker.module.css";

const themes: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "Same as my device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

// Applies at once, and stays in this browser.
export function ThemePicker() {
  const { theme, onThemeChange } = use(ThemeContext);
  return (
    <section
      className={styles.picker}
      onChange={(event) => onThemeChange((event.target as HTMLInputElement).value as ThemeChoice)}
    >
      {/* A new key, because the top bar changes it too. */}
      <Chips
        key={theme}
        label="Theme"
        name="theme"
        pickOne
        options={themes}
        defaultValues={[theme]}
      />
    </section>
  );
}
