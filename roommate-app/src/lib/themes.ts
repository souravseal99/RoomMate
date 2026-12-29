import type { ThemeConfig } from '@/types/themeTypes';

export const themes: ThemeConfig[] = [
  {
    name: 'white',
    label: 'White',
    className: '',
    swatch: '#127475',
    fontLabel: 'Fraunces + Plus Jakarta Sans',
    colorScheme: 'light',
  },
  {
    name: 'minimalist',
    label: 'Minimalist',
    className: 'theme-minimalist',
    swatch: '#60495A',
    fontLabel: 'Fraunces + Plus Jakarta Sans',
    colorScheme: 'light',
  },
  {
    name: 'dark',
    label: 'Dark',
    className: 'theme-dark',
    swatch: '#DDD92A',
    fontLabel: 'Fraunces + Plus Jakarta Sans',
    colorScheme: 'dark',
  },
];

export const DEFAULT_THEME = 'white';

export function getTheme(name: string): ThemeConfig {
  return themes.find((t) => t.name === name) ?? themes[0];
}
