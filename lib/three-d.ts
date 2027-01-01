// Whether the page is laid out for the 3D. This is data-3d on <html>, and the
// "With 3D" styles in app/globals.css depend on it. It's missing when the page
// is plain, empty while the 3D is on its way, and "ready" once it's showing.

/**
 * Shorter windows can't fit the words and a picture together: a phone held
 * sideways, or a PC that's zoomed in a lot. They get the plain page. Wide
 * windows need more height because their words are larger.
 */
const ROOM = "(min-height: 560px), (min-height: 460px) and (max-width: 1365px)";

/**
 * Runs before the page is drawn. Nearly every browser can show the 3D, so the
 * room for it is made from the start. If that waited for the 3D to arrive, the
 * page would change length under someone who had already started reading, and
 * going back to it would land in the wrong place.
 */
export const expect3D = `if(window.WebGL2RenderingContext&&matchMedia("${ROOM}").matches)document.documentElement.dataset["3d"]=""`;

const page = () => document.documentElement.dataset;
let ready = false;

/**
 * Calls `start` whenever there's room for the 3D, now or later. In between,
 * the page is plain.
 */
export function whenRoomFor3D(start: () => void, signal: AbortSignal) {
  if (!("WebGL2RenderingContext" in window)) return;
  ready = false;
  const room = matchMedia(ROOM);
  const check = () => {
    if (!room.matches) {
      delete page()["3d"];
      return;
    }
    page()["3d"] = ready ? "ready" : "";
    start();
  };
  room.addEventListener("change", check, { signal });
  check();
}

/** Fades the 3D in, once there is something to see. */
export function showStage() {
  ready = true;
  if ("3d" in page()) page()["3d"] = "ready";
}

/** Turns the page back into plain text and pictures. */
export function giveUpOn3D() {
  delete page()["3d"];
}
