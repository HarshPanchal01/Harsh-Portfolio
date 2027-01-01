// Whether the page is laid out for the 3D. This is data-3d on <html>, and the
// "With 3D" styles in app/globals.css depend on it.

/**
 * Runs before the page is drawn. Nearly every browser can show the 3D, so the
 * room for it is made from the start. If that waited for the 3D to arrive, the
 * page would change length under someone who had already started reading, and
 * going back to it would land in the wrong place.
 */
export const expect3D = `if(window.WebGL2RenderingContext)document.documentElement.dataset["3d"]=""`;

export const expecting3D = () => "3d" in document.documentElement.dataset;

/** Fades the 3D in, once there is something to see. */
export function showStage() {
  document.documentElement.dataset["3d"] = "ready";
}

/** Turns the page back into plain text, without losing the visitor's place. */
export function giveUpOn3D() {
  const middle = innerHeight / 2;
  const reading = [...document.querySelectorAll("section, footer")].find(
    (section) => section.getBoundingClientRect().bottom > middle,
  );
  const atTop = scrollY < middle;
  delete document.documentElement.dataset["3d"];
  if (!atTop) reading?.scrollIntoView({ block: "start", behavior: "instant" });
}
