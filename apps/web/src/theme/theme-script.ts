// apps/web/src/theme/theme-script.ts
import { ACCENTS } from "./accents";

// Runs before React hydration to set theme attributes + the accent CSS var
// from localStorage, preventing a flash of the wrong theme/accent. The accent
// shade map is embedded from ACCENTS (single source of truth) so a stored
// non-violet accent paints correctly on first frame.
const SHADES = JSON.stringify(ACCENTS);

export const THEME_BOOTSTRAP = `
(function () {
  try {
    var shades = ${SHADES};
    var m = localStorage.getItem("recurr.theme");
    if (m !== "light" && m !== "dark") {
      m = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    var a = localStorage.getItem("recurr.accent");
    if (!a || !shades[a]) a = "violet";
    var el = document.documentElement;
    el.setAttribute("data-theme", m);
    el.setAttribute("data-accent", a);
    el.style.setProperty("--accent", shades[a][m]);
  } catch (e) {}
})();
`;
