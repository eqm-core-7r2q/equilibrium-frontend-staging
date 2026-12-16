// Equilibrium light or dark choice for the plain pages (item 130): the sign-in page, the rate engine page, the Master Admin
// console and the public quote page. One file, loaded as an ordinary script in the page's head so the choice is applied before
// the first paint (these pages allow no inline script).
//
// The choice is "system" (follow the device, the default), "light" or "dark". It is kept in the browser's localStorage under the
// key the app uses (item 121), so the pages and the app on one origin share it. A storage that throws (private mode, blocked
// storage) leaves "system" and the page works as before. Nothing is sent anywhere.
//
// The theme is one attribute, data-eq-theme, on the root element and on each element handed to attach(). The style sheets read it:
// "light" and "dark" select their palette, anything else (including no attribute) follows prefers-color-scheme.
(() => {
  "use strict";
  if (window.EQ_THEME) return;
  const KEY = "eqm.appearance", VALUES = ["system", "light", "dark"];
  const roots = new Set(), listeners = new Set();
  const valid = (v) => (VALUES.includes(v) ? v : "system");
  const read = () => { try { return valid(window.localStorage.getItem(KEY)); } catch { return "system"; } };
  let current = read();
  const paint = (el) => { try { el.setAttribute("data-eq-theme", current); } catch { /* element gone */ } };
  const apply = () => { paint(document.documentElement); roots.forEach(paint); listeners.forEach((fn) => { try { fn(current); } catch { /* a listener must not stop the others */ } }); };
  const api = {
    values: VALUES.slice(),
    get: () => current,
    set(next) {
      current = valid(next);
      try { window.localStorage.setItem(KEY, current); } catch { /* not kept: this page load only */ }
      apply();
    },
    // an app root (for example .ma-app) gets the same attribute, so its own style sheet can scope the palette under itself
    attach(el) { if (el) { roots.add(el); paint(el); } },
    // a <select> of the three values: shows the choice, changes it, and follows changes made elsewhere on the page
    bind(select) {
      if (!select || select.__eqTheme) return;
      select.__eqTheme = true;
      const show = () => { if (select.value !== current) select.value = current; };
      show();
      select.addEventListener("change", () => api.set(select.value));
      listeners.add(show);
    },
  };
  window.EQ_THEME = api;
  paint(document.documentElement);
  // another tab on the same origin changed it
  window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) { current = read(); apply(); } });
  const bindAll = () => document.querySelectorAll("select[data-eq-theme-select]").forEach((s) => api.bind(s));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindAll); else bindAll();
})();
