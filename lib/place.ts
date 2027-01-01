// Keeps the visitor at the part they were reading when the page changes length:
// a phone is turned, a window is resized, or the 3D comes or goes.

/** Call this before anything else listens to scrolling. */
export function keepPlace(signal: AbortSignal) {
  const page = document.body;
  const sections = [...document.querySelectorAll<HTMLElement>("section, footer")];
  let length = page.offsetHeight;
  /** What's in the middle of the window, and how far through it, from 0 to 1 */
  let place: { section: HTMLElement; through: number } | null = null;

  const remember = () => {
    // The browser can scroll by itself while the page changes length. That
    // isn't the visitor moving, so it doesn't count.
    if (page.offsetHeight !== length) return;
    place = null;
    if (scrollY < 10) return; // The top stays the top.
    const middle = innerHeight / 2;
    for (const section of sections) {
      const { top, bottom, height } = section.getBoundingClientRect();
      if (bottom <= middle) continue;
      place = { section, through: (middle - top) / height };
      return;
    }
  };

  // This runs after the page is laid out and before it's drawn, so nobody
  // sees the wrong part go by.
  const changed = new ResizeObserver(() => {
    if (page.offsetHeight === length) return;
    length = page.offsetHeight;
    if (!place) return;
    const { top, height } = place.section.getBoundingClientRect();
    const middle = scrollY + top + place.through * height;
    scrollTo({ top: middle - innerHeight / 2, behavior: "instant" });
  });

  remember();
  addEventListener("scroll", remember, { passive: true, signal });
  changed.observe(page);
  signal.addEventListener("abort", () => changed.disconnect());
}
