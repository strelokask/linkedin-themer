/* Popup: render the theme list, highlight the active one, persist selection. */
(function () {
  "use strict";

  const { THEMES } = window.LinkedInThemer;
  const listEl = document.getElementById("theme-list");

  /** Build the little 3-stripe color preview for a theme. */
  function swatch(theme) {
    const el = document.createElement("span");
    el.className = "swatch";
    const p = theme.palette || {
      bg: "#fff", surface: "#f3f6f8", accent: "#0a66c2"
    };
    [p.bg, p.surface, p.accent].forEach((c) => {
      const s = document.createElement("span");
      s.style.background = c;
      el.appendChild(s);
    });
    return el;
  }

  function render(activeId) {
    listEl.innerHTML = "";
    Object.entries(THEMES).forEach(([id, theme]) => {
      const li = document.createElement("li");

      const btn = document.createElement("button");
      btn.className = "theme-item" + (id === activeId ? " active" : "");
      btn.type = "button";

      const name = document.createElement("span");
      name.className = "name";
      name.textContent = theme.label;

      const check = document.createElement("span");
      check.className = "check";
      check.textContent = "✓";

      btn.append(swatch(theme), name, check);
      btn.addEventListener("click", () => {
        chrome.storage.sync.set({ theme: id });
        render(id);
      });

      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  chrome.storage.sync.get({ theme: "default" }, ({ theme }) => render(theme));
})();
