export const clamp = (v: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, v));

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Starts and stops gently. Takes and returns 0 to 1. */
export const soft = (t: number) => t * t * (3 - 2 * t);

/** The same, but gentler at both ends. Used for the camera and the trains. */
export const softer = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** How far `t` is through the part between `from` and `to`, moving gently. */
export const part = (t: number, from: number, to: number) => softer(clamp((t - from) / (to - from)));
