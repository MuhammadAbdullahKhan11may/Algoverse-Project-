# Theme

One place for every colour in AlgoVerse. Two themes: Dark (default) and Light.

| File | What it holds |
|---|---|
| `theme.css` | All colour tokens (CSS variables), one block per theme |
| `themes.js` | The list of themes, the default, saving and loading, and the script that runs before the first paint |
| `ThemeProvider.jsx` | Holds the active theme for the app (used once, in `homepage/src/main.jsx`) |
| `ThemeContext.jsx` | `useTheme()` |
| `ThemeDropdown.jsx`, `theme-dropdown.css` | The theme menu in the dashboard navbar |
| `index.js` | Exports |
| `package.json` | Marks the folder as ES modules, because `vite.config.js` imports `themes.js` |

## How it works

1. `homepage/vite.config.js` puts a small script from `themes.js` in `<head>`. It reads `localStorage['algoverse-theme']` and sets `<html data-theme="dark|light">` before anything is painted. A missing or unknown value means Dark.
2. `theme.css` gives every token a value for that attribute.
3. Components use the tokens, so switching only changes the attribute. Only components that call `useTheme()` render again; workspaces and playback are not touched.

## Using colours in a component

Most components need only CSS. Never write a hex or `rgba()` colour in a component stylesheet.

```css
.my-card {
  background: var(--surface-primary);
  border: 1px solid var(--border-color);
  color: var(--text-body);
}
.my-card.is-active { background: rgb(var(--accent-rgb) / 0.12); }          /* a tint */
.my-card.is-filled { background: var(--accent-fill-2); color: var(--on-fill); }
.my-card:hover { box-shadow: 0 0 20px rgb(var(--accent-rgb) / calc(0.4 * var(--glow-strength))); }
```

- **`--text-primary` or `--on-fill`?** `--text-primary` is white in Dark and near-black in Light. `--on-fill` is white in both, for text on a coloured fill.
- **States:** each family (`success`, `teal`, `warning`, `error`, `rose`, `info`, `sky`, `orange`, `pink`) has a tint channel (`--x-rgb`). Most also have a solid colour (`--x-color`), text for tinted areas (`--x-text`), a border (`--x-edge`) and text for the solid colour (`--on-x`).
- **Shadows and glows** with blur use `--shadow-strength` or `--glow-strength`, which are lower in Light.
- **SVG:** use CSS (`fill: var(--…)`) or `style`. The attributes `fill="…"` and `stopColor="…"` do not accept variables.
- **Buttons in the dashboard:** `.dash button { color: inherit }` outranks a single class, so write `.dash .my-button { color: … }`.

If JavaScript needs the theme: `const { theme, setTheme, themes } = useTheme();`

## Changing or adding a theme

- **Change a colour:** edit its value in `theme.css`. If you change `--bg-primary`, change `chrome` in `themes.js` too.
- **Add a theme:** copy the light block in `theme.css` under a new `data-theme` id, add an entry to `THEMES` in `themes.js`, and add an icon to `ICONS` in `ThemeDropdown.jsx`. Every block must define the same tokens.

## Not controlled by tokens

- The homepage illustrations are dark PNG files. Light recolours them with `--art-filter` and `--art-blend`.
- The favicon in `index.html` keeps its purple.
- `#000` in the `mask-image` rules of `global.css` controls transparency and is never visible.
