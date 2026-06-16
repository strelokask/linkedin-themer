# LinkedIn Themer

A small Chrome extension (Manifest V3) that re-themes LinkedIn beyond the
built-in light/dark modes. Pick a preset — **Dim, Solarized (Light/Dark),
Sepia, Nord, High Contrast** — or build your **own palette** with color
pickers. Themes apply instantly to every open LinkedIn tab and are remembered
across sessions.

It works by injecting a `<style>` tag into linkedin.com that overrides
LinkedIn's Artdeco design tokens (CSS variables) plus a few key surfaces. A
`MutationObserver` keeps the styles applied through LinkedIn's single-page-app
navigation.

```
linkedin-themer/
├── manifest.json        # MV3 manifest (permissions, content script, popup)
├── src/
│   ├── themes.js        # theme palettes + CSS generator (shared)
│   ├── content.js       # injects/keeps the theme on linkedin.com
│   ├── popup.html/.css/.js   # the toolbar theme picker
└── README.md
```

---

## Install (load unpacked)

1. Open Chrome and go to `chrome://extensions`.
2. Toggle **Developer mode** on (top-right).
3. Click **Load unpacked**.
4. Select the `linkedin-themer/` folder (the one containing `manifest.json`).
5. The extension appears in the list. Pin it: click the puzzle-piece icon in
   the toolbar → pin **LinkedIn Themer**.

> Works the same in any Chromium browser: **Edge** (`edge://extensions`),
> **Brave**, **Arc**, **Opera**.

---

## Use it

1. Open or refresh a `https://www.linkedin.com/` tab.
2. Click the **LinkedIn Themer** toolbar icon.
3. Click a theme. It applies immediately — no reload needed — and the active
   theme is marked with a ✓.
4. Choose **LinkedIn (default)** to turn theming off and restore the original
   look.

Your choice is saved with `chrome.storage.sync`, so it follows your Chrome
profile to other machines where you're signed in.

### Build your own colors

1. In the popup, pick **Custom…**. A color editor appears below the list.
2. Each row is one palette slot — **Background, Cards / panels, Inputs /
   nested, Text, Muted text, Borders, Accent, Text on accent**. Click a swatch
   and choose any color; the LinkedIn tab updates live as you drag.
3. The dark/light "color-scheme" (scrollbars, native controls) is picked
   automatically from your background brightness.
4. **Reset to default** restores the starting palette.

Your custom palette is stored as `customPalette` in `chrome.storage.sync`
alongside the selected theme.

---

## After you change the code

Edited a file? Go to `chrome://extensions` and click the **↻ reload** icon on
the LinkedIn Themer card, then refresh your LinkedIn tab.

- **Theme colors / new theme** → edit `src/themes.js`.
- **Which elements get styled** → edit the selectors in `buildCss()` in
  `src/themes.js`.
- **Popup look** → `src/popup.css` / `src/popup.html`.

### Add your own theme

In `src/themes.js`, add an entry to the `THEMES` object:

```js
"my-theme": {
  label: "My Theme",
  scheme: "dark",            // "dark" | "light" | "normal"
  palette: {
    bg: "#101418",           // page background
    surface: "#171c22",      // cards / nav / panels
    surfaceAlt: "#1e242b",   // inputs / nested surfaces
    text: "#e8eef4",         // main text
    textMuted: "#9aa6b2",    // secondary text
    border: "#28303a",       // borders / dividers
    accent: "#5db0ff",       // links + primary buttons
    accentText: "#06121f"    // text on the accent button
  }
}
```

Reload the extension — it shows up in the popup automatically (the list is
generated from `THEMES`).

---

## Troubleshooting

- **Nothing changes** — make sure the tab URL is `www.linkedin.com` and that you
  refreshed it after installing. The content script only runs on
  `https://www.linkedin.com/*`.
- **Only part of the page is themed** — LinkedIn ships UI experiments with
  different class names, so some panels may slip through. Add the missing
  selector to `buildCss()` in `src/themes.js` and reload.
- **It breaks after a LinkedIn redesign** — LinkedIn changes its DOM/classes
  over time; the selectors in `buildCss()` are the maintenance surface. This is
  expected for any CSS-injection extension.

---

## Notes & roadmap

- No network access, no analytics, no data collection. The only permissions are
  `storage` (save your pick) and host access to `www.linkedin.com`.
- The extension has no custom icon yet, so Chrome shows a default puzzle piece.
  To add one: drop `icons/icon16.png`, `icon48.png`, `icon128.png` in the folder
  and add an `"icons"` block + `"action.default_icon"` to `manifest.json`.
- **Planned:** save multiple named custom palettes, import/export themes, and
  per-page accent overrides.