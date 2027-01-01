// The page follows the visitor's device until they use the theme button.
// Their choice is then kept in the browser under this name.
const KEY = "theme";

/**
 * Runs before the page is drawn. If it waited for React, a visitor who chose
 * dark on a light device would see a white flash on every visit.
 */
export const applySavedTheme = `try{const t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;

const device = "(prefers-color-scheme: dark)";

export function isDark() {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : matchMedia(device).matches;
}

/** Calls back whenever the theme changes, from the button or the device. */
export function onThemeChange(callback: () => void, signal: AbortSignal) {
  const watcher = new MutationObserver(callback);
  watcher.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  signal.addEventListener("abort", () => watcher.disconnect());
  matchMedia(device).addEventListener("change", callback, { signal });
}

export function switchTheme() {
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Some private windows block storage. The switch still works for this visit.
  }
}
