// Links to a section of this page scroll there smoothly. The browser's own
// smooth scrolling isn't used because its speed can't be set, and this page is
// long. Without JavaScript, or with less movement asked for, they jump.

/** In milliseconds. Far sections take longer, but never more than `MOST`. */
const LEAST = 700;
const MOST = 1800;

/** Anything that means the visitor wants to take over */
const TAKING_OVER = ["wheel", "touchstart", "pointerdown", "keydown"];

export function glideLinks(signal: AbortSignal) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let current = new AbortController();
  signal.addEventListener("abort", () => current.abort());

  const clicked = (e: MouseEvent) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const section = link && document.getElementById(link.hash.slice(1));
    // Ctrl or Cmd and a click opens a new tab, so leave that to the browser.
    if (!section || calm.matches || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();

    // What the browser would have done: the address changes, the Back button
    // returns here, and the Tab key carries on from the section.
    if (link.hash !== location.hash) history.pushState(null, "", link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    section.addEventListener("blur", () => section.removeAttribute("tabindex"), { once: true });

    current.abort();
    current = new AbortController();
    glideTo(section, current);
  };
  document.addEventListener("click", clicked, { signal });
}

function glideTo(section: HTMLElement, glide: AbortController) {
  const from = scrollY;
  // The gap is set in app/globals.css, so jumping and gliding end in one place.
  const gap = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  const end = document.documentElement.scrollHeight - innerHeight;
  const to = Math.min(end, Math.max(0, from + section.getBoundingClientRect().top - gap));
  const time = Math.min(MOST, LEAST + Math.abs(to - from) * 0.12);
  const started = performance.now();

  const { signal } = glide;
  for (const event of TAKING_OVER) {
    addEventListener(event, () => glide.abort(), { passive: true, signal });
  }
  const step = (now: number) => {
    if (signal.aborted) return;
    const t = Math.min(1, Math.max(0, (now - started) / time));
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    scrollTo({ top: from + (to - from) * eased, behavior: "instant" });
    if (t < 1) requestAnimationFrame(step);
    else glide.abort();
  };
  requestAnimationFrame(step);
}
