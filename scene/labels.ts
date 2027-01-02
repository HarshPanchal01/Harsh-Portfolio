// Puts the names of the stops on the map. They're ordinary HTML from
// components/intro.tsx, moved to wherever each stop is in the picture.

import { clamp } from "./math";
import type { Spot } from "./map";

/** Turns a place in the scene into a place in the window, in CSS pixels. */
export type ToWindow = (x: number, y: number, z: number) => Point;

type Point = { x: number; y: number };

type Box = { left: number; top: number; width: number; height: number };

const touching = (a: Box, b: Box, gap: number) =>
  a.left < b.left + b.width + gap &&
  b.left < a.left + a.width + gap &&
  a.top < b.top + b.height + gap &&
  b.top < a.top + a.height + gap;

/** In CSS pixels: from a stop to its name, and to its card beyond other names */
const NEAR = 12;
const PAST_NAMES = 88;
/** Two stops closer than this, up or down the window, would hide each other's names. */
const CROWDED = 44;
/** From the middle of a job's dot to its edge */
const DOT = 9;
/** Any further than this from its stop, and a name would seem to belong to another one. */
const TOO_FAR = 16;
/** The room to leave for the thin line between a stop and its card */
const LEADER = 8;
/** How far a card can move to miss the names near it */
const SHIFTS = [0, -8, 8, -16, 16, -24, 24, -32, 32, -40];
/** The space to leave at the window's edges */
const EDGE = 8;

/**
 * Spreads places out so that they're in order with enough room between them,
 * and each one moves as little as it can. `room` is what each needs from its
 * middle. A heavy one stays put and the others move around it.
 */
function spread(places: { y: number; room: number; weight: number }[]) {
  // Places that would overlap are joined into a group, which moves as one.
  const groups: { y: number; weight: number; offsets: number[] }[] = [];
  let before = 0;
  let offset = 0;
  for (const { y, room, weight } of places) {
    offset += before + room;
    before = room;
    let group = { y: y - offset, weight, offsets: [offset] };
    while (groups.length && groups[groups.length - 1].y > group.y) {
      const last = groups.pop()!;
      const both = last.weight + group.weight;
      group = {
        y: (last.y * last.weight + group.y * group.weight) / both,
        weight: both,
        offsets: [...last.offsets, ...group.offsets],
      };
    }
    groups.push(group);
  }
  return groups.flatMap(({ y, offsets }) => offsets.map((offset) => y + offset));
}

export function createLabels(list: HTMLElement, spots: Spot[]) {
  const labels = [...list.querySelectorAll<HTMLElement>("[data-stop]")].map((element) => ({
    element,
    spot: spots.find(({ name }) => name === element.dataset.stop)!,
    isCard: element.tagName === "LI",
    width: 0,
    height: 0,
  }));
  const cards = labels.filter(({ isCard }) => isCard);
  const names = labels.filter(({ isCard }) => !isCard);
  // The names down each side of the line, in order from top to bottom
  const sides = [true, false].map((east) =>
    labels.filter(({ spot }) => spot.east === east).sort((a, b) => a.spot.z - b.spot.z),
  );
  let named = true;
  let windowWidth = 1;
  let windowHeight = 1;

  const put = (element: HTMLElement, { left, top }: Box) => {
    element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  };

  /** Where the names go, each beside its stop. Any without room there are left out. */
  const arrange = (at: Map<Spot, Point>) =>
    sides.flatMap((side) => {
      const middles = spread(
        side.map(({ spot, isCard, height }) => ({
          y: at.get(spot)!.y,
          room: (isCard ? LEADER : height) / 2,
          weight: isCard ? 1000 : 1,
        })),
      );
      return side.flatMap(({ element, spot, isCard, width, height }, i) => {
        const stop = at.get(spot)!;
        if (isCard || Math.abs(middles[i] - stop.y) > TOO_FAR) return [];
        const left = spot.east ? stop.x + NEAR : stop.x - NEAR - width;
        return [{ element, left, top: middles[i] - height / 2, width, height }];
      });
    });

  return {
    /** Call this when the window changes. `showNames` is off when there's no room. */
    resize(width: number, height: number, showNames: boolean) {
      windowWidth = width;
      windowHeight = height;
      named = showNames;
      for (const label of labels) {
        label.width = label.element.offsetWidth;
        label.height = label.element.offsetHeight;
      }
    },

    place(toWindow: ToWindow) {
      const at = new Map(labels.map(({ spot }) => [spot, toWindow(spot.x, 0.4, spot.z)]));
      const nameBoxes = named ? arrange(at) : [];
      const taken: Box[] = [];

      for (const { element, spot, width, height } of cards) {
        const stop = at.get(spot)!;
        // It stands beside its stop, or further out if there are names there.
        const crowded =
          named &&
          names.some((other) => other.spot.east === spot.east && Math.abs(at.get(other.spot)!.y - stop.y) < CROWDED);
        const gap = crowded ? PAST_NAMES : NEAR * 2;
        const card: Box = {
          left: spot.east ? stop.x + gap : stop.x - gap - width,
          top: stop.y - height / 2,
          width,
          height,
        };
        const inside = clamp(card.left, EDGE, windowWidth - width - EDGE);
        // With no room beside the stop, it stands above.
        if (Math.abs(inside - card.left) > gap - NEAR) card.top = stop.y - height - 16;
        card.left = inside;
        const shift = SHIFTS.find((by) => !nameBoxes.some((name) => touching({ ...card, top: card.top + by }, name, 1)));
        card.top = Math.min(card.top + (shift ?? 0), windowHeight - height - EDGE);
        // Cards never cover each other.
        for (const other of taken) {
          if (touching(card, other, EDGE)) card.top = other.top + other.height + EDGE;
        }
        taken.push(card);
        put(element, card);

        // A thin line from the card's edge back to its stop
        const across = stop.x - (spot.east ? card.left : card.left + width);
        const down = stop.y - (card.top + height / 2);
        const reach = crowded ? Math.max(0, Math.hypot(across, down) - DOT) : 0;
        element.style.setProperty("--from", spot.east ? "0%" : "100%");
        element.style.setProperty("--reach", `${reach.toFixed(1)}px`);
        element.style.setProperty("--tilt", `${Math.atan2(down, across).toFixed(4)}rad`);
      }

      const shown = new Set<HTMLElement>();
      for (const { element, ...name } of nameBoxes) {
        if (taken.some((card) => touching(card, name, 0))) continue;
        shown.add(element);
        put(element, name);
      }
      for (const { element } of names) element.style.visibility = shown.has(element) ? "" : "hidden";
    },
  };
}
