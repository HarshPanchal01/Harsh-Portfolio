// The page follows the visitor's device until they use the theme button.
// Their choice is then kept in the browser under this name.
const KEY = "theme";

/**
 * Runs before the page is drawn. If it waited for React, a visitor who chose
 * dark on a light device would see a white flash on every visit.
 */
export const applySavedTheme = `try{const t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;

export function switchTheme() {
  const root = document.documentElement;
  const now =
    root.dataset.theme ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = now === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Some private windows block storage. The switch still works for this visit.
  }
}
