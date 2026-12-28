import type { ReactNode } from "react";
import type { ThemeChoice } from "~/core/theme";
import type { Viewer } from "~/core/viewer";
import { Footer } from "./footer";
import { NavigationProgress } from "./navigation-progress";
import styles from "./shell.module.css";
import { TopBar } from "./top-bar";

type ShellProps = {
  viewer: Viewer | null;
  playStoreUrl: string | null;
  year: number;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
  // A page about one task, such as signing in, shows without the top bar and footer.
  standalone?: boolean;
  hideFooter?: boolean;
  children: ReactNode;
};

export function Shell({
  viewer,
  playStoreUrl,
  year,
  theme,
  onThemeChange,
  standalone = false,
  hideFooter = false,
  children,
}: ShellProps) {
  const main = (
    <main id="main" tabIndex={-1}>
      {children}
    </main>
  );
  if (standalone) {
    return (
      <>
        <NavigationProgress />
        {main}
      </>
    );
  }
  return (
    <>
      <NavigationProgress />
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <TopBar
        viewer={viewer}
        playStoreUrl={playStoreUrl}
        theme={theme}
        onThemeChange={onThemeChange}
      />
      {main}
      {!hideFooter && <Footer playStoreUrl={playStoreUrl} year={year} />}
    </>
  );
}
