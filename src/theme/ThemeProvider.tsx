import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettingsStore } from '@/store/settingsStore';

import {
  type ColorScheme,
  darkScheme,
  elevation,
  hitSlop,
  lightScheme,
  motion,
  radii,
  spacing,
} from './tokens';
import { typeScale } from './typography';

export type Theme = {
  colors: ColorScheme;
  isDark: boolean;
  spacing: typeof spacing;
  radii: typeof radii;
  elevation: typeof elevation;
  type: typeof typeScale;
  motion: typeof motion;
  hitSlop: typeof hitSlop;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const systemScheme = useColorScheme();
  const themeMode = useSettingsStore((state) => state.themeMode);

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';

  const value = useMemo<Theme>(
    () => ({
      colors: isDark ? darkScheme : lightScheme,
      isDark,
      spacing,
      radii,
      elevation,
      type: typeScale,
      motion,
      hitSlop,
    }),
    [isDark],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}

/** Convenience for the common case of only needing colours. */
export function useColors(): ColorScheme {
  return useTheme().colors;
}
