import { BoxGeometry, Group } from "three";
import type { Paint } from "./paint";
import { solid, spun } from "./shapes";

/** Each building as [x, z, width, depth, height]. */
const BUILDINGS = [
  [-12.4, -17, 2.6, 2.6, 7.4],
  [-8, -13, 3, 3, 6],
  [-4, -17, 2.6, 3, 9],
  [6, -18, 3, 2.6, 10.5],
  [10.4, -15, 2.6, 2.6, 6.5],
  [14, -19, 2.8, 2.8, 8.5],
  [18, -16.5, 2.4, 2.4, 4.6],
];

/** A few blocks and the tower, so it's clear which city this is. */
export function createCity(paint: Paint) {
  const city = new Group();

  const stone = paint.material("#f4f4f6", "#17171a", { roughness: 0.55, shine: [0.47, 0.71] });
  const block = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  for (const [x, z, width, depth, height] of BUILDINGS) {
    const building = solid(block, stone);
    building.scale.set(width, height, depth);
    building.position.set(x, 0, z);
    city.add(building);
  }

  const concrete = paint.material("#eeeef0", "#242428", { roughness: 0.45, shine: [0.6, 0.94] });
  const ring = paint.lamp("#a1a1a6", "#ff3b30", 2.4, { shine: [0.6, 0.33] });
  const tower = new Group();
  tower.add(
    solid(spun([[1.15, 0], [0.8, 1], [0.54, 4], [0.38, 9], [0.32, 14]]), concrete),
    solid(
      spun([
        [0.32, 13.5], [1.05, 13.9], [1.34, 14.3], [1.26, 14.9], [0.66, 15.3], [0.3, 15.7],
        [0.23, 18.4], [0.45, 18.5], [0.45, 18.9], [0.13, 19], [0.06, 24], [0, 24],
      ]),
      concrete,
    ),
    solid(spun([[1.35, 14.32], [1.38, 14.48], [1.32, 14.66]]), ring),
  );
  tower.position.set(1, 0, -15);
  tower.scale.setScalar(0.74);
  city.add(tower);

  return city;
}
