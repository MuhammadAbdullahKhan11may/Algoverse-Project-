import { createContext, useContext } from 'react';

export const ThemeContext = createContext(null);

/* { theme, setTheme(id), themes } — most components do not need this: CSS variables are enough. */
export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
}
