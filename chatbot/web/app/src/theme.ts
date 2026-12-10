export type Theme = "dark" | "light";
const KEY = "dlec-theme";

export function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* stockage indisponible : thème par défaut */
  }
  return window.matchMedia("(min-width: 768px)").matches ? "dark" : "light";
}

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* sans stockage, le choix vaut pour la page */
  }
}
