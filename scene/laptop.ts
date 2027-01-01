// A laptop that starts closed, opens, and comes closer to show its screen.

import { Group } from "three";
import type { Device } from "./desk";
import { clamp, mix, part } from "./math";
import type { Paint } from "./paint";
import { BAR } from "./plan";
import { createScreen } from "./screen";
import { boxes, slab, solid, type Box } from "./shapes";

const WIDTH = 4.8;
const DEPTH = 3.12;
/** How far the lid turns to be open */
const OPEN = 1.87;
/** Once it's close, where its picture starts and how tall it is, as parts of the window */
const TOP = 0.108;
const TALL = 0.622;
/** How much of the window's bottom the figures need, in CSS pixels */
const FIGURES = 205;
/** When it's `TALL`, how much of that is below the point the camera looks at */
const BELOW = 0.36;
/** The space between it and the words below it, as a part of the window */
const GAP = 0.03;

export function createLaptop(paint: Paint): Device {
  const aluminium = paint.material("#d6d7db", "#6f7075", { metalness: 0.92, roughness: 0.32, shine: [0.42, 0.52] });
  const plastic = paint.material("#1a1a1c", "#0c0c0d", { roughness: 0.55, shine: [0.08, 0.2] });
  const pad = paint.material("#b4b5ba", "#4d4e53", { metalness: 0.9, roughness: 0.45, shine: [0.31, 0.4] });
  const black = paint.material("#0c0c0e", "#050506", { roughness: 0.16, clearcoat: 1, shine: [0.05, 0.39] });

  const touchpad = solid(slab(1.65, 0.95, 0.01, 0.06, 0.002), pad, false);
  touchpad.position.set(0, 0.124, 0.92);

  // Everything in the lid is placed from the hinge, so turning it opens it.
  const lid = new Group();
  lid.position.set(0, 0.145, -DEPTH / 2);
  const back = solid(slab(WIDTH, DEPTH, 0.07, 0.16, 0.025, 14), aluminium);
  back.position.z = DEPTH / 2;
  const bezel = solid(slab(WIDTH - 0.06, DEPTH - 0.06, 0.012, 0.14, 0.003, 14), black, false);
  bezel.position.set(0, -0.008, DEPTH / 2);
  const screenWidth = WIDTH - 0.26;
  const screen = createScreen(screenWidth, (screenWidth * 9) / 16, 0.05);
  screen.mesh.rotation.x = Math.PI / 2;
  screen.mesh.position.set(0, -0.0105, DEPTH / 2 + 0.02);
  lid.add(back, bezel, screen.mesh);

  const group = new Group();
  group.add(
    solid(slab(WIDTH, DEPTH, 0.13, 0.16, 0.03, 14), aluminium),
    solid(boxes(keys()), plastic, false),
    touchpad,
    lid,
  );

  return {
    group,
    screens: [screen],
    pose(turn, { aspect, height, tall, free }) {
      const open = part(turn, 0.08, 0.55);
      const closer = part(turn, 0.3, 0.72);
      lid.rotation.x = -OPEN * open;
      screen.light(part(turn, 0.28, 0.5));
      group.rotation.y = mix(-0.62, 0, part(turn, 0, 0.6));

      // Narrow windows need the camera further back to fit its full width, and
      // it also has to fit between the top bar and the words below it.
      const room = Math.max(0.2, free.bottom - GAP - BAR / height);
      const back = tall ? Math.max(1.05 / aspect, TALL / room) : Math.max(1, 1.5 / aspect);
      // In a short window it shrinks to stay above the figures. `oy` moves up
      // with it, so that its top edge stays in the same place.
      const size = tall ? 1 : clamp((1 - FIGURES / height - TOP) / TALL, 0.5, 1);
      const up = (1 - size) * (0.5 - TOP - 0.13);
      return {
        x: 0,
        y: mix(0.3, 1.5, open),
        z: mix(0, -1.2, closer),
        az: 0,
        el: mix(0.42, 0.06, closer),
        d: mix(15, 12.6 / size, closer) * back,
        ox: 0,
        // It starts below the name, then moves up to leave room for the figures.
        oy: tall ? mix(0.08, Math.min(-0.04, free.bottom - GAP - 0.5 - BELOW / back), closer) : mix(0.16, -0.13 - up, closer),
      };
    },
  };
}

function keys() {
  const list: Box[] = [];
  const key = (width: number, x: number, z: number) => list.push([width, 0.014, 0.2, x, 0.135, z]);
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 14; column++) key(0.235, (column - 6.5) * 0.275, -0.98 + row * 0.245);
  }
  // The bottom row: the space bar with four keys on each side
  key(1.5, 0, 0.245);
  for (let column = 0; column < 4; column++) {
    for (const side of [-1, 1]) key(0.235, side * (1.79 - column * 0.275), 0.245);
  }
  return list;
}
