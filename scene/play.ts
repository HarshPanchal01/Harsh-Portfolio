// Lets visitors play with a station: drag it to turn it, and click the train to
// open its doors. The page still scrolls normally, with a finger too.

import type { Stage } from "./stage";

/** Moving less than this, in CSS pixels, is a click and not a drag. */
const STILL = 6;
/** How far dragging across the whole window turns the station */
const WHOLE_WINDOW = 2.4;
/** How far each press of an arrow key turns it */
const KEY = 0.2;

/** `playing` says whether a station is standing still on screen. */
export function playWithStation(film: HTMLElement, stage: Stage, playing: () => boolean, signal: AbortSignal) {
  const button = film.querySelector<HTMLButtonElement>(".hint")!;
  let drag: { id: number; x: number; y: number; turn: number; moved: boolean } | null = null;

  const tried = () => (film.dataset.tried = "");
  const openDoors = (open: boolean) => {
    stage.openDoors(open);
    button.setAttribute("aria-pressed", String(open));
    if (open) tried();
  };
  /** Words can still be selected, and links still work. */
  const onPicture = (e: PointerEvent) =>
    playing() && e.target instanceof Element && !e.target.closest("a, button, .words");

  const end = () => {
    drag = null;
    delete film.dataset.turning;
  };

  film.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !e.isPrimary || !onPicture(e)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, turn: stage.turned(), moved: false };
      film.dataset.turning = "";
    },
    { signal },
  );
  film.addEventListener(
    "pointermove",
    (e) => {
      if (drag?.id === e.pointerId) {
        const across = e.clientX - drag.x;
        if (!drag.moved && Math.abs(across) < STILL) return;
        if (!drag.moved) {
          drag.moved = true;
          // Carry on if the pointer leaves the window.
          film.setPointerCapture(e.pointerId);
          tried();
        }
        if (playing()) stage.turnTo(drag.turn - (across / innerWidth) * WHOLE_WINDOW);
      } else if (e.pointerType === "mouse") {
        const over = onPicture(e) ? stage.under(e.clientX, e.clientY) : null;
        film.style.cursor = over === "train" ? "pointer" : over === "station" ? "grab" : "";
      }
    },
    { passive: true, signal },
  );
  film.addEventListener(
    "pointerup",
    (e) => {
      if (drag?.id !== e.pointerId) return;
      const clicked = !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < STILL;
      if (clicked && playing() && stage.under(e.clientX, e.clientY) === "train") openDoors(!stage.doorsOpen());
      end();
    },
    { signal },
  );
  // The browser takes over when a finger starts to scroll.
  film.addEventListener("pointercancel", end, { signal });

  button.addEventListener("click", () => openDoors(!stage.doorsOpen()), { signal });
  button.addEventListener(
    "keydown",
    (e) => {
      const way = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
      if (!way) return;
      e.preventDefault();
      stage.turnTo(stage.turned() + way * KEY);
    },
    { signal },
  );

  return {
    /** Puts the station back as it was, because the train is leaving. */
    reset() {
      if (stage.doorsOpen()) openDoors(false);
      if (stage.turned()) stage.turnTo(0);
      film.style.cursor = "";
      end();
    },
  };
}
