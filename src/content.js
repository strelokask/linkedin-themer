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
  const { THEMES, buildCss } = window.LinkedInThemer;

  let currentCss = "";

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

  function apply(themeId) {
    const theme = THEMES[themeId] || THEMES.default;
    currentCss = buildCss(theme);
    ensureStyleEl().textContent = currentCss;
    document.documentElement.setAttribute("data-linkedin-theme", themeId);
  }

  // Initial load.
  chrome.storage.sync.get({ theme: "default" }, ({ theme }) => apply(theme));

  // React to selections made in the popup.
  chrome.storage.onChanged.addListener((changes, area) => {
    if ((area === "sync" || area === "local") && changes.theme) {
      apply(changes.theme.newValue);
    }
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
