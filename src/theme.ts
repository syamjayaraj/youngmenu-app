import { createThemePair } from "@floyet/ui";
import type { FloyetTheme } from "@floyet/ui";
import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";

const pair = createThemePair("youngmenu");
export type AppTheme = FloyetTheme;

const ThemeContext = createContext<AppTheme>(pair.light);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  return React.createElement(ThemeContext.Provider, { value: scheme === "dark" ? pair.dark : pair.light }, children);
}

export const useTheme = () => useContext(ThemeContext);
