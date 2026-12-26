/*
 * The list of themes. The colours themselves live in theme.css, one block per id.
 *   id        value of <html data-theme="…"> and of the saved preference
 *   label     text shown in the theme dropdown
 *   chrome    browser address-bar colour (meta theme-color); same as --bg-primary
 *
 * This file is also read by vite.config.js, so it must not import React or CSS.
 */
export const THEMES = [
  { id: 'dark', label: 'Dark Mode', shortLabel: 'Dark', chrome: '#00011c' },
  { id: 'light', label: 'Light Mode', shortLabel: 'Light', chrome: '#f8f7fd' },
];

export const DEFAULT_THEME = 'dark';
export const STORAGE_KEY = 'algoverse-theme';

export const isTheme = (id) => THEMES.some((theme) => theme.id === id);

/* Sets the theme on the page. Everything else follows from the CSS variables. */
export function applyTheme(id) {
  document.documentElement.dataset.theme = id;
  const chrome = THEMES.find((theme) => theme.id === id).chrome;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', chrome);
}

/* Storage can be blocked by the browser; the theme then lasts until the page is reloaded. */
export function readSavedTheme() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(id) {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch { /* see readSavedTheme */ }
}

/*
 * Small script that vite.config.js places in <head>. It sets the saved theme before the
 * first paint, so a light-theme visitor never sees a dark flash while the app loads.
 */
export function themeInitScript() {
  const chromeById = Object.fromEntries(THEMES.map(({ id, chrome }) => [id, chrome]));
  return `(function(){var c=${JSON.stringify(chromeById)},t;`
    + `try{t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)})}catch(e){}`
    + `if(!Object.prototype.hasOwnProperty.call(c,t))t=${JSON.stringify(DEFAULT_THEME)};`
    + 'document.documentElement.setAttribute("data-theme",t);'
    + 'var m=document.querySelector(\'meta[name="theme-color"]\');if(m)m.setAttribute("content",c[t]);})();';
}
