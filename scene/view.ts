// Where the camera stands, and how it's moved back until something fits the
// space that the words leave.

/** How much the camera can see, from top to bottom, in degrees */
export const LENS = 26;
const SPREAD = Math.tan((LENS / 2) * (Math.PI / 180));

/**
 * What the camera looks at (x, y, z), from which side (az), how far down (el)
 * and how far away (d). ox and oy move the picture off-centre, which leaves
 * clean space for the words.
 */
export type View = {
  x: number;
  y: number;
  z: number;
  az: number;
  el: number;
  d: number;
  ox: number;
  oy: number;
};

/**
 * The part of the window that a screen's words leave for the picture, as parts
 * of its width and height from the top left. `left` only counts when the words
 * are beside the picture, and `bottom` when they're below it.
 */
export type Free = { left: number; top: number; bottom: number };

/** How much of the window's top is behind the top bar, in CSS pixels */
export const BAR = 60;

/** A part of the window, as parts of its width and height from the top left */
export type Area = { left: number; right: number; top: number; bottom: number };

export type Point = [x: number, y: number, z: number];

/**
 * The view that makes these points fill an area as much as they can without
 * leaving it. `aspect` is the window's width divided by its height. `lowest` is
 * how far down the window the picture comes.
 */
export function fit(
  points: Point[],
  { az, el }: Pick<View, "az" | "el">,
  area: Area,
  aspect: number,
): View & { lowest: number } {
  const middle = [0, 1, 2].map((k) => {
    const values = points.map((point) => point[k]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  });
  // How far each point is to the camera's right, above it, and towards it
  const seen = points.map((point) => {
    const [x, y, z] = point.map((value, k) => value - middle[k]);
    const back = x * Math.sin(az) + z * Math.cos(az);
    return {
      right: x * Math.cos(az) - z * Math.sin(az),
      up: y * Math.cos(el) - back * Math.sin(el),
      near: y * Math.sin(el) + back * Math.cos(el),
    };
  });
  /** The edges of the picture from a distance, as parts of the window from its middle */
  const edges = (d: number) => {
    const across = seen.map((p) => p.right / (d - p.near) / SPREAD / aspect / 2);
    const upwards = seen.map((p) => p.up / (d - p.near) / SPREAD / 2);
    return { left: Math.min(...across), right: Math.max(...across), low: Math.min(...upwards), high: Math.max(...upwards) };
  };
  const width = Math.max(0.05, area.right - area.left);
  const height = Math.max(0.05, area.bottom - area.top);

  let close = Math.max(...seen.map((p) => p.near)) + 0.5;
  let far = 5000;
  for (let i = 0; i < 40; i++) {
    const d = (close + far) / 2;
    const { left, right, low, high } = edges(d);
    if (right - left > width || high - low > height) close = d;
    else far = d;
  }
  const { left, right, low, high } = edges(far);
  const oy = (area.top + area.bottom) / 2 - 0.5 + (low + high) / 2;
  return {
    x: middle[0],
    y: middle[1],
    z: middle[2],
    az,
    el,
    d: far,
    ox: (area.left + area.right) / 2 - 0.5 - (left + right) / 2,
    oy,
    lowest: 0.5 + oy - low,
  };
}
