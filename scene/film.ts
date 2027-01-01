// Connects the page to the 3D. It turns the scroll position into "which screen,
// and how far to the next one", tells the stage, and fades the words to match.

import { projects } from "@/content/site";
import { isDark, onThemeChange } from "@/lib/theme";
import { showStage } from "@/lib/three-d";
import { clamp, soft } from "./math";
import type { Free } from "./plan";
import { createStage } from "./stage";

/**
 * When each device moves, measured in window heights from when its screen
 * settles. Phones start turning on the way in, and finish a little early.
 */
const TURNS = { laptop: { early: 0, spare: 0 }, phones: { early: 0.4, spare: 0.3 } };

/**
 * When two blocks of words on one screen change places, as parts of its scroll.
 * In between, a laptop has the screen to itself. With less movement there's
 * nothing to watch, so one follows the other straight away.
 */
const SWAP = { first: 0.2, second: 0.68, over: 0.16 };
const QUICK_SWAP = { first: 0.4, second: 0.5, over: 0.1 };

/** Starts the 3D. Everything stops and is cleared away when `signal` aborts. */
export async function playFilm(film: HTMLElement, signal: AbortSignal) {
  const box = film.querySelector<HTMLElement>(".stage")!;
  const canvas = box.querySelector("canvas")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const shots = [...film.querySelectorAll<HTMLElement>(".shot")].map((element) => ({
    /** One block of words, or two that take turns */
    blocks: [...element.querySelectorAll<HTMLElement>(".words")],
    beside: element.classList.contains("side"),
    element,
    /** Where it reaches the top of the window */
    top: 0,
    /** How far the page scrolls while it stays on screen */
    hold: 0,
  }));
  // The map's screens come first, then one for each project.
  const firstProject = shots.length - projects.length;
  let height = 1;
  /** The page is plain for now, because the window is too short for the 3D. */
  let resting = false;

  const stage = createStage(canvas, calm);
  const showAllWords = () => {
    for (const { blocks } of shots) for (const words of blocks) words.removeAttribute("style");
  };
  signal.addEventListener("abort", () => {
    stage.dispose();
    showAllWords();
  });

  const fade = (words: HTMLElement, arriving: number, leaving: number) => {
    const shown = Math.min(arriving, leaving);
    const from = arriving < 1 ? 1 : -1;
    const rise = calm.matches ? 0 : (1 - shown) * 44 * from;
    words.style.opacity = shown.toFixed(3);
    words.style.transform = `translateY(${rise.toFixed(1)}px)`;
    // Only the look changes. Hiding them fully would also hide them from
    // screen readers and from searching the page.
    words.style.pointerEvents = shown < 0.5 ? "none" : "";
  };

  const scrolled = () => {
    if (resting) return;
    const y = scrollY;
    let i = 0;
    while (i < shots.length - 1 && y >= shots[i + 1].top) i++;

    // A screen first holds still, then moves on to the next one. `held` and
    // `moved` go from 0 to 1 through those two parts.
    const past = y - shots[i].top;
    const held = clamp(past / shots[i].hold);
    const moved = i < shots.length - 1 ? clamp((past - shots[i].hold) / height) : 0;

    const swap = calm.matches ? QUICK_SWAP : SWAP;
    for (const { blocks, top, hold } of shots) {
      // How far up the window it has come, and how far it has left
      const entered = top === 0 ? 1 : 1 - (top - y) / height;
      const left = (y - top - hold) / height;
      const arriving = soft(clamp((entered - 0.5) / 0.45));
      const leaving = soft(clamp(1 - (left - 0.02) / 0.38));
      if (blocks.length === 1) {
        fade(blocks[0], arriving, leaving);
      } else {
        const through = (y - top) / hold;
        fade(blocks[0], arriving, soft(clamp(1 - (through - swap.first) / swap.over)));
        fade(blocks[1], soft(clamp((through - swap.second) / swap.over)), leaving);
      }
    }

    // The map travels between its screens. Anything after it is a new picture,
    // so the old one fades out and the new one fades in.
    const cut = i >= firstProject - 1;
    const dip = (t: number, quickly = 1.5) => soft(clamp(Math.abs(t * 2 - 1) * quickly));
    const at = i + moved;
    const near = Math.round(at);
    const project = near < firstProject ? null : near - firstProject;
    const stop = Math.min(at, firstProject - 1);

    // The picture is cleared from behind words that sit beside it. A cut can
    // switch that while nothing is showing, and the map has to fade it in.
    const fadesIn = !cut && !shots[i].beside && shots[i + 1].beside;
    const veil = fadesIn ? clamp((moved - 0.3) * 2.5) : Number(shots[near].beside);
    box.style.setProperty("--veil", veil.toFixed(3));

    let turn = 0;
    if (project !== null) {
      const { early, spare } = TURNS[projects[project].shownOn];
      const { top, hold } = shots[near];
      turn = clamp((y - top + early * height) / (hold + (early - spare) * height));
    }

    if (calm.matches) {
      // No travelling: fade out, change the picture, fade in. A screen with two
      // blocks of words has a picture for each.
      const two = shots[i].blocks.length > 1;
      canvas.style.opacity = (moved || !two ? dip(moved) : dip(held, 5)).toFixed(3);
      if (project !== null) turn = shots[near].blocks.length > 1 && turn < 0.5 ? 0 : 1;
      stage.scrollTo({ stop: Math.round(stop), drift: 0, project, turn });
    } else {
      canvas.style.opacity = cut ? dip(moved).toFixed(3) : "";
      stage.scrollTo({ stop, drift: moved ? 0.5 - moved : held - 0.5, project, turn });
    }
  };

  /**
   * Someone using the Tab key can reach a link whose words have faded out.
   * This moves the page to where those words can be seen.
   */
  const focused = ({ target }: FocusEvent) => {
    if (resting) return;
    const words = (target as Element).closest<HTMLElement>(".words");
    const shot = shots.find(({ blocks }) => words && blocks.includes(words));
    if (!words || !shot || Number(words.style.opacity) > 0.5) return;
    scrollTo({ top: shot.top + shot.hold * (words === shot.blocks[0] ? 0.1 : 0.9), behavior: "instant" });
  };

  /** Where the words above the picture end, and the words below it start. */
  const freeSpace = ({ blocks, beside }: (typeof shots)[number]): Free => {
    // The words slide as they fade, so this is measured from inside them.
    const edge = (words: HTMLElement, side: "top" | "bottom") => {
      const child = side === "top" ? words.firstElementChild! : words.lastElementChild!;
      const within = child.getBoundingClientRect()[side] - words.getBoundingClientRect().top;
      return (words.offsetTop + within) / height;
    };
    return {
      top: beside ? 0 : edge(blocks[0], "bottom"),
      bottom: beside || blocks.length > 1 ? edge(blocks[blocks.length - 1], "top") : 1,
    };
  };

  const measure = () => {
    // The stage has no size while the page is plain.
    resting = box.clientHeight === 0;
    if (resting) {
      showAllWords();
      return;
    }
    height = box.clientHeight;
    for (const shot of shots) {
      shot.top = shot.element.getBoundingClientRect().top + scrollY;
      shot.hold = shot.element.offsetHeight - height;
    }
    const tall = getComputedStyle(box).getPropertyValue("--words").trim() === "below";
    stage.resize(box.clientWidth, height, tall, shots.map(freeSpace));
    scrolled();
  };

  const themed = () => stage.theme(isDark());
  measure();
  themed();

  addEventListener("scroll", scrolled, { passive: true, signal });
  film.addEventListener("focusin", focused, { signal });
  calm.addEventListener("change", measure, { signal });
  onThemeChange(themed, signal);
  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      stage.lookAt((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    },
    { passive: true, signal },
  );

  const sizes = new ResizeObserver(measure);
  sizes.observe(box);
  sizes.observe(film);
  // Nothing is drawn after the last project has scrolled away.
  const seen = new IntersectionObserver(([entry]) => stage.show(entry.isIntersecting));
  seen.observe(box);
  signal.addEventListener("abort", () => {
    sizes.disconnect();
    seen.disconnect();
  });

  await stage.start();
  if (!signal.aborted) showStage();
}
