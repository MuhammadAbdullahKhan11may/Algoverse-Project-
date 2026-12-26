import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { ThemeContext } from './ThemeContext.jsx';
import { THEMES, applyTheme, isTheme, readSavedTheme, saveTheme } from './themes.js';

/*
 * Holds the active theme for the whole app. Switching changes one attribute on <html>;
 * only components that call useTheme() render again, so workspaces and playback are untouched.
 */
export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readSavedTheme);

  useLayoutEffect(() => { applyTheme(theme); }, [theme]);

  const setTheme = useCallback((id) => {
    if (!isTheme(id)) return;
    saveTheme(id);
    setThemeState(id);
  }, []);

  const value = useMemo(() => ({ theme, setTheme, themes: THEMES }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
