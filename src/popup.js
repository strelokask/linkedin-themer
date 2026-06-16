/* Popup: theme list + live custom-color editor. */
(function () {
  "use strict";

  const { THEMES, PALETTE_FIELDS, CUSTOM_SEED } = window.LinkedInThemer;

  const listEl = document.getElementById("theme-list");
  const editorEl = document.getElementById("editor");
  const rowsEl = document.getElementById("editor-rows");
  const resetEl = document.getElementById("reset");

  // Working copy of the custom palette; loaded from storage on open.
  let palette = { ...CUSTOM_SEED };
  // Keep a handle to the "custom" row's swatch so we can refresh it live
  // without rebuilding the whole list (which would close the color picker).
  let customSwatchEl = null;

  /** 3-stripe color preview (bg / surface / accent). */
  function swatch(pal) {
    const el = document.createElement("span");
    el.className = "swatch";
    [pal.bg, pal.surface, pal.accent].forEach((c) => {
      const s = document.createElement("span");
      s.style.background = c;
      el.appendChild(s);
    });
    return el;
  }

  function paletteOf(id, theme) {
    if (id === "custom") return palette;
    return theme.palette || { bg: "#fff", surface: "#f3f6f8", accent: "#0a66c2" };
  }

  function save() {
    chrome.storage.sync.set({ theme: "custom", customPalette: { ...palette } });
  }

  function refreshCustomSwatch() {
    if (!customSwatchEl) return;
    const fresh = swatch(palette);
    customSwatchEl.replaceWith(fresh);
    customSwatchEl = fresh;
  }

  function renderEditor() {
    rowsEl.innerHTML = "";
    PALETTE_FIELDS.forEach(({ key, label }) => {
      const row = document.createElement("label");
      row.className = "ed-row";

      const input = document.createElement("input");
      input.type = "color";
      input.value = palette[key];

      const name = document.createElement("span");
      name.className = "ed-label";
      name.textContent = label;

      const hex = document.createElement("span");
      hex.className = "ed-hex";
      hex.textContent = palette[key];

      input.addEventListener("input", () => {
        palette[key] = input.value;
        hex.textContent = input.value;
        refreshCustomSwatch();
        save(); // live re-apply on the page via storage.onChanged
      });

      row.append(input, name, hex);
      rowsEl.appendChild(row);
    });
  }

  function render(activeId) {
    listEl.innerHTML = "";
    customSwatchEl = null;

    Object.entries(THEMES).forEach(([id, theme]) => {
      const li = document.createElement("li");

      const btn = document.createElement("button");
      btn.className = "theme-item" + (id === activeId ? " active" : "");
      btn.type = "button";

      const sw = swatch(paletteOf(id, theme));
      if (id === "custom") customSwatchEl = sw;

      const name = document.createElement("span");
      name.className = "name";
      name.textContent = theme.label;

      const check = document.createElement("span");
      check.className = "check";
      check.textContent = "✓";

      btn.append(sw, name, check);
      btn.addEventListener("click", () => {
        if (id === "custom") {
          save();
        } else {
          chrome.storage.sync.set({ theme: id });
        }
        render(id);
      });

      li.appendChild(btn);
      listEl.appendChild(li);
    });

    // Show the editor only while the custom theme is selected.
    const isCustom = activeId === "custom";
    editorEl.hidden = !isCustom;
    if (isCustom) renderEditor();
  }

  // Reset = go back to LinkedIn's original look (theming off).
  resetEl.addEventListener("click", () => {
    chrome.storage.sync.set({ theme: "default" });
    render("default");
  });

  chrome.storage.sync.get(
    { theme: "default", customPalette: CUSTOM_SEED },
    ({ theme, customPalette }) => {
      palette = { ...CUSTOM_SEED, ...customPalette };
      render(theme);
    }
  );
})();
