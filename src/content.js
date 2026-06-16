/*
 * Content script: keeps the selected theme applied on LinkedIn.
 *
 * - Reads the saved theme from chrome.storage.sync and injects a <style> tag.
 * - Updates live when the popup changes the theme (storage.onChanged).
 * - Survives LinkedIn's single-page-app navigation: a MutationObserver
 *   re-attaches / refreshes the <style> if LinkedIn's DOM churn removes it.
 */
(function () {
  "use strict";

  const STYLE_ID = "linkedin-themer-style";
  const { THEMES, buildCss, schemeForBg, CUSTOM_SEED } = window.LinkedInThemer;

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

  function apply() {
    currentCss = buildCss(resolveTheme());
    ensureStyleEl().textContent = currentCss;
    document.documentElement.setAttribute("data-linkedin-theme", state.theme);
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

  // Keep our style present and current despite SPA re-renders.
  const observer = new MutationObserver(() => {
    const el = document.getElementById(STYLE_ID);
    if (!el && currentCss) {
      ensureStyleEl().textContent = currentCss;
    } else if (el && el.textContent !== currentCss) {
      el.textContent = currentCss;
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
