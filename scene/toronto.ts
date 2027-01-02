// Shapes for the map, from the same open data and in the same units as
// content/line-1.ts: 8 to a kilometre, x going east and z going south.
// Each place is [x, z].

export type Spot = [x: number, z: number];

/** The path of Line 1, from Finch down to Union and up to Vaughan. */
export const LINE_1: Spot[] = [
  [0.9, -99.1], [0, -71.4], [0.3, -65.6], [-1.6, -32.9], [-2.5, -25.2], [-2.4, -18.8],
  [-1.9, -17.8], [-0.3, -2], [0.2, 5.9], [-0.3, 8.3], [0.9, 20.8], [0.1, 22.2], [-2.6, 22.5],
  [-3.5, 21.3], [-4.3, 18], [-5.2, 8.3], [-5, 5.6], [-6, 1], [-6.8, 0.4], [-12.3, 0.2],
  [-13.6, -13.1], [-16.2, -14.3], [-17.4, -19.9], [-23.8, -24.4], [-26.5, -29.3], [-27.1, -36.8],
  [-28.6, -43.9], [-29.4, -55.6], [-29.3, -65.5], [-29.9, -67.4], [-33.7, -73.2], [-34.5, -81.7],
  [-35.5, -82.8], [-38.5, -84], [-46, -83.9], [-48.9, -86], [-49.7, -88.2], [-49.5, -99.3],
  [-49.8, -101.2], [-51.7, -103.6], [-65.4, -112.9], [-66.8, -120.2], [-66.9, -127.8],
];

/** Lake Ontario's shore, from west to east, and on past the edges of the picture. */
export const SHORE: Spot[] = [
  [-900, 120],
  [-166.1, 56.3], [-116, 53.3], [-74, 35], [-56.7, 21.4], [-31.7, 27.6], [-8.9, 28.8], [5.7, 28.2],
  [28.3, 23.9], [47.7, 16.3], [70.3, 12], [100.8, -7.8], [128.7, -30.9], [181.9, -33.3],
  [900, -60],
];

export const CN_TOWER: Spot = [-6, 24.9];

/**
 * Where the city really has tall buildings. Each area has a middle, a size, how
 * many buildings to put there, and the height of the tallest.
 */
export const TALL_AREAS: { middle: Spot; size: Spot; count: number; height: number }[] = [
  { middle: [-4, 15.5], size: [15, 13], count: 26, height: 6 }, // downtown
  { middle: [1, 0.8], size: [17, 9], count: 12, height: 3.6 }, // Bloor-Yonge
  { middle: [-1.6, -15.3], size: [7, 5], count: 5, height: 2.6 }, // St Clair
  { middle: [-2.2, -31], size: [9, 7], count: 9, height: 4 }, // Eglinton
  { middle: [1, -89.5], size: [11, 26], count: 16, height: 4 }, // North York
];
