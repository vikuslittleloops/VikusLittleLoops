// The admin panel's look, dark or light, remembered on each device. Dark until
// someone chooses. The colours are in admin.css.
const KEY = "vll_admin_theme";
const PAGE = { dark: ["#15101a", "#fbeaf1"], light: ["#fff7f9", "#4a2c3a"] }; // background and text

export function savedTheme() {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function setTheme(theme) {
  document.documentElement.dataset.admin = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", PAGE[theme][0]);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private window: the choice lasts until the page is closed.
  }
}

// scripts/prerender.mjs puts this in the /admin page, so the look is right from
// the first moment and doesn't flash while the panel is loading.
export const ADMIN_HEAD = `<style>${Object.entries(PAGE)
  .map(([theme, [back, text]]) => `html[data-admin=${theme}],html[data-admin=${theme}] body{background:${back};color:${text};color-scheme:${theme}}`)
  .join("")}html[data-admin] body::before{display:none}</style><script>(function(t){try{t=localStorage.getItem("${KEY}")}catch(e){}t=t==="light"?t:"dark";document.documentElement.dataset.admin=t;document.querySelector('meta[name="theme-color"]').content=t==="light"?"${PAGE.light[0]}":"${PAGE.dark[0]}"})()</script>`;
