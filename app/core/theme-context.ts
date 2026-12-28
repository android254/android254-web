import { createContext } from "react";
import type { ThemeChoice } from "./theme";

type ThemeControl = { theme: ThemeChoice; onThemeChange: (theme: ThemeChoice) => void };

export const ThemeContext = createContext<ThemeControl>({
  theme: "system",
  onThemeChange: () => {},
});
