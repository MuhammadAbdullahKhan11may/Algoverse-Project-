# Theme

One place for every colour in AlgoVerse. The app has one permanent appearance: a black navbar, white and light-blue surfaces, and blue and cyan accents. There is no theme switch, and nothing is saved in the browser.

| File | What it holds |
|---|---|
| `theme.css` | All colour tokens (CSS variables). Imported once, in `homepage/src/main.jsx`, before the app's styles |
| `screenshots/` | Design references. The `*-new-theme.png` images are the source of the homepage illustrations; the `*-dark.png` and `*-light.png` images show the earlier purple design |

## Using colours in a component

Never write a hex or `rgba()` colour in a component stylesheet.

```css
.my-card {
  background: var(--surface-primary);
  border: 1px solid var(--border-color);
  color: var(--text-body);
}
.my-card.is-active { background: rgb(var(--accent-rgb) / 0.12); }          /* a tint */
.my-card.is-filled { background: var(--accent-fill-1); color: var(--on-fill); }
```

- **Text:** `--text-primary` is dark navy, for light surfaces. `--on-fill` is white, for text on a coloured fill. `--nav-text` is white, for the black navbars and the footer.
- **States:** each family (`success`, `teal`, `warning`, `error`, `rose`, `info`, `sky`, `orange`, `pink`) has a tint channel (`--x-rgb`). Most also have a solid colour (`--x-color`), text for tinted areas (`--x-text`), a border (`--x-edge`) and text for the solid colour (`--on-x`).
- **Accent and info:** the accent is electric blue and `info` is deep navy, because many diagrams show both at once.
- **Shadows and glows** with blur use `--shadow-strength` or `--glow-strength`.
- **SVG:** use CSS (`fill: var(--…)`) or `style`. The attributes `fill="…"` and `stopColor="…"` do not accept variables.
- **Buttons in the dashboard:** `.dash button { color: inherit }` outranks a single class, so write `.dash .my-button { color: … }`.

To change a colour, edit its value in `theme.css`. If you change `--nav-bg`, change the `theme-color` in `index.html` too.

## Not controlled by tokens

- The homepage illustrations are PNG files in `homepage/assets/`.
- The favicon in `index.html` has its own blue.
- `#000` in the `mask-image` rules of `global.css` controls transparency and is never visible.
