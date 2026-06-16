/*
 * Content script: keeps the selected theme applied on LinkedIn.
 *
 * Two mechanisms work together:
 *
 *   1. An injected <style> tag (CSS). Handles design tokens, text, links,
 *      buttons and any element we *can* name with a stable selector.
 *
 *   2. A JS "repaint" pass. LinkedIn now ships many surfaces (cards, the top
 *      nav, side panels) with hashed CSS-module class names like `fe6f45b1`
 *      that change every build and don't read from the artdeco color tokens,
 *      so no static selector can hit them. Instead we read each element's
 *      *computed* background and repaint the white ones to our surface color.
 *      getComputedStyle works regardless of class hashing or stylesheet origin
 *      (LinkedIn's CSS is cross-origin, so we can't read its rules), and it's
 *      surgical: only elements that actually render white get touched.
 *
 * Both survive LinkedIn's single-page-app churn via a MutationObserver.
 */
(function () {
  "use strict";

  const STYLE_ID = "linkedin-themer-style";
  const PAINT_ATTR = "data-lit-painted";
  const { THEMES, buildCss, schemeForBg, CUSTOM_SEED } = window.LinkedInThemer;

  // Backgrounds (as getComputedStyle reports them) that we treat as a card /
  // panel surface and recolor.
  const WHITES = new Set(["rgb(255, 255, 255)", "rgb(254, 254, 254)"]);

  let currentCss = "";
  const state = { theme: "default", customPalette: CUSTOM_SEED };

  function ensureStyleEl() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      // documentElement always exists at document_start; head may not yet.
      (document.head || document.documentElement).appendChild(el);
    }
    return el;
  }

  /** Resolve the theme to render — the custom one is built from stored colors. */
  function resolveTheme() {
    if (state.theme === "custom") {
      const palette = state.customPalette || CUSTOM_SEED;
      return { scheme: schemeForBg(palette.bg), palette };
    }
    return THEMES[state.theme] || THEMES.default;
  }

  /** The active palette, or null for the default (no-override) theme. */
  function currentPalette() {
    return resolveTheme().palette;
  }

  // --- JS repaint of hashed-class white surfaces -------------------------

  /** Remove every inline background override we previously applied. */
  function clearPaint() {
    document.querySelectorAll("[" + PAINT_ATTR + "]").forEach((el) => {
      el.style.removeProperty("background-color");
      el.removeAttribute(PAINT_ATTR);
    });
  }

  /** Repaint white elements within `node` (an element subtree). */
  function paintTree(node) {
    if (!node || node.nodeType !== 1) return;
    const palette = currentPalette();
    if (!palette) return;
    const els = [node, ...node.querySelectorAll("*")];
    for (const el of els) {
      if (el.id === STYLE_ID) continue;
      // Already ours — skip (keeps the pass idempotent and cheap).
      if (el.hasAttribute(PAINT_ATTR)) continue;
      if (WHITES.has(getComputedStyle(el).backgroundColor)) {
        el.style.setProperty("background-color", palette.surface, "important");
        el.setAttribute(PAINT_ATTR, "");
      }
    }
  }

  // Coalesce repaint requests into one rAF so SPA mutation bursts and fast
  // scrolling don't trigger a full style recalc per DOM change.
  let pending = [];
  let scheduled = false;
  function schedulePaint(node) {
    if (!currentPalette()) return;
    pending.push(node || document.body);
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      const nodes = pending;
      pending = [];
      nodes.forEach(paintTree);
    });
  }

  // --- Apply / wire-up ----------------------------------------------------

  function apply() {
    currentCss = buildCss(resolveTheme());
    ensureStyleEl().textContent = currentCss;
    document.documentElement.setAttribute("data-linkedin-theme", state.theme);
    // Drop old overrides so a theme/color switch re-evaluates from scratch,
    // then repaint the whole document with the new palette.
    clearPaint();
    schedulePaint(document.body);
  }

  // Initial load.
  chrome.storage.sync.get(state, (saved) => {
    state.theme = saved.theme;
    state.customPalette = saved.customPalette;
    apply();
  });

  // React to selections / live edits made in the popup.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" && area !== "local") return;
    if (changes.theme) state.theme = changes.theme.newValue;
    if (changes.customPalette) state.customPalette = changes.customPalette.newValue;
    if (changes.theme || changes.customPalette) apply();
  });

  // Keep our style present/current and repaint freshly-added subtrees as
  // LinkedIn renders them.
  const observer = new MutationObserver((mutations) => {
    const el = document.getElementById(STYLE_ID);
    if (!el && currentCss) {
      ensureStyleEl().textContent = currentCss;
    } else if (el && el.textContent !== currentCss) {
      el.textContent = currentCss;
    }
    for (const m of mutations) {
      for (const added of m.addedNodes) {
        if (added.nodeType === 1) schedulePaint(added);
      }
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
