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

  /**
   * Palette slots, in editor order. Drives both the CSS generator (the keys)
   * and the custom-theme editor UI (the human labels).
   */
  const PALETTE_FIELDS = [
    { key: "bg", label: "Background" },
    { key: "surface", label: "Cards / panels" },
    { key: "surfaceAlt", label: "Inputs / nested" },
    { key: "text", label: "Text" },
    { key: "textMuted", label: "Muted text" },
    { key: "border", label: "Borders" },
    { key: "accent", label: "Accent (links/buttons)" },
    { key: "accentText", label: "Text on accent" }
  ];

  /** Starting point for the custom theme + the "Reset to default" target. */
  const CUSTOM_SEED = {
    bg: "#1b1f23", surface: "#24292e", surfaceAlt: "#2d333b",
    text: "#e6edf3", textMuted: "#9aa5b1", border: "#30363d",
    accent: "#4493f8", accentText: "#ffffff"
  };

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
    },

    custom: {
      label: "Custom…",
      // scheme is derived at runtime from the chosen background; the palette
      // here is only the editor's starting point — the live values live in
      // chrome.storage as `customPalette`.
      scheme: "dark",
      palette: CUSTOM_SEED
    }
  };

  /** Pick a sensible color-scheme ("dark"/"light") from a background hex. */
  function schemeForBg(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "normal";
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    // Perceived luminance (ITU-R BT.601).
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum < 0.5 ? "dark" : "light";
  }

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
.scaffold-layout-toolbar,
.scaffold-finite-scroll,
.feed-container-theme,
.core-rail,
.scaffold-layout__main,
.scaffold-layout__aside,
.relative.scaffold-layout-container {
  background-color: ${p.bg} !important;
  color: ${p.text} !important;
}

/*
 * Cards & surfaces. LinkedIn renames component classes often and many cards
 * don't reference the CSS-variable tokens above, so we cast a wide, direct
 * net: known component classes + structural fallbacks + any "*-card*" class.
 */
.artdeco-card,
[class*="artdeco-card"],
div[class*="-card"], section[class*="-card"], article[class*="-card"],
.scaffold-layout__main > div,
.scaffold-layout__aside > div,
.scaffold-layout__main section,
.scaffold-layout__aside section,
.share-box-feed-entry__wrapper, .share-box, .share-creation-state,
.feed-shared-update-v2, .fie-impression-container,
.update-components-actor, .update-components-update-v2,
.msg-overlay-list-bubble, .msg-overlay-conversation-bubble,
.msg-conversations-container, .msg-s-message-list-container,
.artdeco-dropdown__content, .artdeco-modal, .artdeco-modal__content,
.artdeco-toast-item, .artdeco-tabpanel,
.pv-top-card, .profile-card, .feed-identity-module,
.news-module, .feed-follows-module, .launchpad-card,
.search-results-page, .search-results__cluster-content,
.scaffold-layout__list, .scaffold-layout__detail,
.entity-result, .occludable-update {
  background-color: ${p.surface} !important;
  color: ${p.text} !important;
  border-color: ${p.border} !important;
}

/* Top navigation */
#global-nav, .global-nav, .global-nav__content, .global-nav__nav,
.global-nav__primary-items, .scaffold-layout-toolbar {
  background-color: ${p.surface} !important;
  border-color: ${p.border} !important;
}
.global-nav__primary-link,
.global-nav__primary-link-text,
.global-nav__primary-link-notification-indicator {
  color: ${p.textMuted} !important;
}

/* Generic text */
h1, h2, h3, h4, h5, h6, p, li, dt, dd, figcaption,
span, a, strong, em,
.update-components-text, .feed-shared-inline-show-more-text,
.t-black, .t-black--light, .t-normal, .t-bold,
.break-words, .visually-hidden + span,
.artdeco-entity-lockup__title, .artdeco-entity-lockup__subtitle {
  color: ${p.text};
}
.t-12, .t-14.t-black--light,
.update-components-actor__description, .feed-shared-actor__sub-description {
  color: ${p.textMuted} !important;
}

/* Icons follow the surrounding text color */
svg[class*="icon"], li-icon svg, .ivm-view-attr__img--centered {
  color: currentColor;
}

/* Inputs */
input, textarea, select,
.search-global-typeahead__input,
[contenteditable="true"] {
  background-color: ${p.surfaceAlt} !important;
  color: ${p.text} !important;
  border-color: ${p.border} !important;
}
::placeholder { color: ${p.textMuted} !important; }

/* Links & buttons */
a, .app-aware-link, .link-without-visited-state {
  color: ${p.accent};
}
.artdeco-button--primary {
  background-color: ${p.accent} !important;
  border-color: ${p.accent} !important;
  color: ${p.accentText} !important;
}
.artdeco-button--secondary, .artdeco-button--tertiary {
  color: ${p.accent} !important;
  border-color: ${p.border} !important;
  background-color: transparent !important;
}
.artdeco-button--muted.artdeco-button--tertiary { color: ${p.textMuted} !important; }

/* Dividers */
.artdeco-divider, hr {
  border-color: ${p.border} !important;
  background-color: ${p.border} !important;
}
`.trim();
  }

  root.LinkedInThemer = {
    THEMES, buildCss, schemeForBg, PALETTE_FIELDS, CUSTOM_SEED
  };
})(typeof window !== "undefined" ? window : globalThis);
