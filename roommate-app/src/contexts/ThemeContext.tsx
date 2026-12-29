import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { themes, DEFAULT_THEME, getTheme } from '@/lib/themes';
import type { ThemeContextType } from '@/types/themeTypes';

const THEME_STORAGE_KEY = 'roommate_theme';

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [themeName, setThemeName] = useState<string>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return themes.some((t) => t.name === saved) ? saved! : DEFAULT_THEME;
  });

  const setTheme = useCallback((name: string) => {
    setThemeName(name);
    localStorage.setItem(THEME_STORAGE_KEY, name);
  }, []);

  useEffect(() => {
    const theme = getTheme(themeName);
    const html = document.documentElement;

    // Remove all defined theme classes
    themes.forEach((t) => {
      if (t.className) {
        html.classList.remove(t.className);
      }
    });

    // Add current theme class if defined
    if (theme.className) {
      html.classList.add(theme.className);
    }

    // Drive Tailwind `dark:` variant and native browser controls from theme metadata (OCP)
    html.classList.toggle('dark', theme.colorScheme === 'dark');
    html.style.colorScheme = theme.colorScheme;
  }, [themeName]);

  const value = useMemo<ThemeContextType>(
    () => ({
      themeName,
      setTheme,
      availableThemes: themes,
    }),
    [themeName, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
