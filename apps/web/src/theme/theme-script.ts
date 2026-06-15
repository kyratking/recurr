// apps/web/src/theme/theme-script.ts
// Runs before React hydration to set theme attributes from localStorage,
// preventing a flash of the wrong theme. Keep it dependency-free and tiny.
export const THEME_BOOTSTRAP = `
(function () {
  try {
    var m = localStorage.getItem("recurr.theme");
    if (m !== "light" && m !== "dark") {
      m = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    var a = localStorage.getItem("recurr.accent") || "violet";
    var el = document.documentElement;
    el.setAttribute("data-theme", m);
    el.setAttribute("data-accent", a);
  } catch (e) {}
})();
`;
