export type ThemeChoice = "system" | "light" | "dark";

const COOKIE = "theme";
const ONE_YEAR_SECONDS = 31_536_000;

export function parseTheme(cookieHeader: string | null): ThemeChoice {
  const value = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  return value === "light" || value === "dark" ? value : "system";
}

export function themeCookie(choice: ThemeChoice): string {
  const maxAge = choice === "system" ? 0 : ONE_YEAR_SECONDS;
  return `${COOKIE}=${choice}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function oppositeTheme(choice: ThemeChoice, systemIsDark: boolean): ThemeChoice {
  const isDark = choice === "dark" || (choice === "system" && systemIsDark);
  return isDark ? "light" : "dark";
}
