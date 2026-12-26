import type { ReactNode } from "react";
import type { ThemeChoice } from "~/core/theme";
import { Footer } from "./footer";
import styles from "./shell.module.css";
import { TopBar } from "./top-bar";

type ShellProps = {
  playStoreUrl: string | null;
  year: number;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
  children: ReactNode;
};

export function Shell({ playStoreUrl, year, theme, onThemeChange, children }: ShellProps) {
  return (
    <>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <TopBar playStoreUrl={playStoreUrl} theme={theme} onThemeChange={onThemeChange} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer playStoreUrl={playStoreUrl} year={year} />
    </>
  );
}
