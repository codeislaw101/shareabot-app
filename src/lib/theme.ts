/** Theme management — persists to localStorage, defaults to system preference */

export type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "shareabot_theme";

export function getStoredTheme(): Theme {
  return (localStorage.getItem(STORAGE_KEY) as Theme) || "system";
}

export function setTheme(theme: Theme) {
  localStorage.setItem(STORAGE_KEY, theme);
  applyTheme(theme);
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", theme);
  }
}

/** Call once on app startup */
export function initTheme() {
  applyTheme(getStoredTheme());
}
