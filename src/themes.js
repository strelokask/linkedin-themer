/*
 * Theme definitions + CSS generator.
 * Loaded both in the content script (to build the injected CSS) and in the
 * popup (to render the theme list). Everything is exposed on a single global
 * `LinkedInThemer` object so it works without ES modules in content scripts.
 *
 * Each palette is a set of *semantic* colors. buildCss() maps those onto
 * LinkedIn's Artdeco design tokens (CSS custom properties) plus a few broad
 * fallback selectors, so a single small palette re-themes most of the UI.
 */
(function (root) {
  "use strict";

  /** @type {Record<string, {label: string, scheme: string, palette: object|null}>} */
  const THEMES = {
    default: {
      label: "LinkedIn (default)",
      scheme: "normal",
      palette: null // null = no override, restores the original look
    },

    dim: {
      label: "Dim Dark",
      scheme: "dark",
      palette: {
        bg: "#1b1f23", surface: "#24292e", surfaceAlt: "#2d333b",
        text: "#e6edf3", textMuted: "#9aa5b1", border: "#30363d",
        accent: "#4493f8", accentText: "#ffffff"
      }
    },

    "solarized-dark": {
      label: "Solarized Dark",
      scheme: "dark",
      palette: {
        bg: "#002b36", surface: "#073642", surfaceAlt: "#08404f",
        text: "#93a1a1", textMuted: "#586e75", border: "#0a4b5a",
        accent: "#268bd2", accentText: "#002b36"
      }
    },

    "solarized-light": {
      label: "Solarized Light",
      scheme: "light",
      palette: {
        bg: "#fdf6e3", surface: "#eee8d5", surfaceAlt: "#e6dfc8",
        text: "#586e75", textMuted: "#93a1a1", border: "#ded8c3",
        accent: "#268bd2", accentText: "#ffffff"
      }
    },

    sepia: {
      label: "Sepia",
      scheme: "light",
      palette: {
        bg: "#f4ecd8", surface: "#efe6d0", surfaceAlt: "#e8dcc0",
        text: "#5b4636", textMuted: "#8a7a66", border: "#ddcfb4",
        accent: "#8b5e34", accentText: "#ffffff"
      }
    },

    nord: {
      label: "Nord",
      scheme: "dark",
      palette: {
        bg: "#2e3440", surface: "#3b4252", surfaceAlt: "#434c5e",
        text: "#eceff4", textMuted: "#d8dee9", border: "#4c566a",
        accent: "#88c0d0", accentText: "#2e3440"
      }
    },

    "high-contrast": {
      label: "High Contrast",
      scheme: "dark",
      palette: {
        bg: "#000000", surface: "#000000", surfaceAlt: "#0a0a0a",
        text: "#ffffff", textMuted: "#d0d0d0", border: "#ffffff",
        accent: "#ffd400", accentText: "#000000"
      }
    }
  };

  /**
   * Turn a theme into a CSS string. Returns "" for the default theme.
   * @param {{scheme: string, palette: object|null}} theme
   */
  function buildCss(theme) {
    if (!theme || !theme.palette) return "";
    const p = theme.palette;
    return `
:root, html {
  color-scheme: ${theme.scheme} !important;

  /* LinkedIn / Artdeco design tokens (cover several naming variants) */
  --color-background-canvas: ${p.bg} !important;
  --color-background-canvas-tint: ${p.bg} !important;
  --color-background-container: ${p.surface} !important;
  --color-background-container-tint: ${p.surfaceAlt} !important;
  --color-background-none: transparent !important;
  --color-surface: ${p.surface} !important;
  --color-surface-tint: ${p.surfaceAlt} !important;
  --color-surface-new: ${p.surface} !important;
  --color-text: ${p.text} !important;
  --color-text-solid: ${p.text} !important;
  --color-text-low-emphasis: ${p.textMuted} !important;
  --color-text-low-emphasis-shift: ${p.textMuted} !important;
  --color-icon: ${p.textMuted} !important;
  --color-border-faint: ${p.border} !important;
  --color-border-low-emphasis: ${p.border} !important;
  --color-border: ${p.border} !important;
  --color-action: ${p.accent} !important;
  --color-action-active: ${p.accent} !important;
  --color-link: ${p.accent} !important;
  --color-link-hover: ${p.accent} !important;
}

/* Page canvas */
body,
.application-outlet,
.authentication-outlet,
.scaffold-layout,
.scaffold-layout__content,
.scaffold-layout-toolbar {
  background-color: ${p.bg} !important;
  color: ${p.text} !important;
}

/* Cards & surfaces */
.artdeco-card,
.feed-shared-update-v2,
.scaffold-layout__main section,
.scaffold-layout__aside section,
.msg-overlay-list-bubble,
.msg-overlay-conversation-bubble,
.artdeco-dropdown__content,
.artdeco-modal,
.pv-top-card,
.profile-card,
.search-results-page,
.update-components-actor {
  background-color: ${p.surface} !important;
  color: ${p.text} !important;
  border-color: ${p.border} !important;
}

/* Top navigation */
.global-nav,
.global-nav__content,
.global-nav__nav {
  background-color: ${p.surface} !important;
  border-color: ${p.border} !important;
}
.global-nav__primary-link,
.global-nav__primary-link-text {
  color: ${p.textMuted} !important;
}

/* Generic text inside content areas */
.feed-shared-update-v2 *,
.artdeco-card *,
.update-components-text,
.t-black, .t-black--light, .t-normal, .t-bold,
span.break-words, .visually-hidden + span {
  color: ${p.text};
}
.t-12, .t-14.t-black--light, .update-components-actor__description {
  color: ${p.textMuted} !important;
}

/* Inputs */
input, textarea, .search-global-typeahead__input {
  background-color: ${p.surfaceAlt} !important;
  color: ${p.text} !important;
  border-color: ${p.border} !important;
}

/* Links & primary actions */
a, .app-aware-link, .link-without-visited-state {
  color: ${p.accent};
}
.artdeco-button--primary {
  background-color: ${p.accent} !important;
  border-color: ${p.accent} !important;
  color: ${p.accentText} !important;
}
.artdeco-button--secondary {
  color: ${p.accent} !important;
  border-color: ${p.accent} !important;
  background-color: transparent !important;
}

/* Dividers */
.artdeco-divider, hr {
  border-color: ${p.border} !important;
  background-color: ${p.border} !important;
}
`.trim();
  }

  root.LinkedInThemer = { THEMES, buildCss };
})(typeof window !== "undefined" ? window : globalThis);
