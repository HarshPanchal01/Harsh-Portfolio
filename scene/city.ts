import { BoxGeometry, Group, InstancedMesh, Matrix4 } from "three";
import type { Paint } from "./paint";
import { solid, spun } from "./shapes";
import { CN_TOWER, TALL_AREAS } from "./toronto";
import type { Track } from "./track";

/** Room to leave around the line, around each building, and around a job's stop */
const LINE_GAP = 1.8;
const GAP = 2.2;
const STOP_GAP = 3.6;

/**
 * Toronto's tall buildings, roughly, and the tower, so it's clear which city
 * this is. None of them hide the stops in `clear`.
 */
export function createCity(paint: Paint, track: Track, clear: { x: number; z: number }[]) {
  const city = new Group();

  // It has to look scattered, but the same on every visit.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const placed: { x: number; z: number; matrix: Matrix4 }[] = [];
  for (const { middle, size, count, height } of TALL_AREAS) {
    const enough = placed.length + count;
    for (let tries = 0; tries < count * 6 && placed.length < enough; tries++) {
      const x = middle[0] + (random() - 0.5) * size[0];
      const z = middle[1] + (random() - 0.5) * size[1];
      if (placed.some((other) => Math.hypot(other.x - x, other.z - z) < GAP)) continue;
      if (clear.some((stop) => Math.hypot(stop.x - x, stop.z - z) < STOP_GAP)) continue;
      if (track.nearest(x, z).away < LINE_GAP) continue;
      const matrix = new Matrix4().makeScale(
        1.2 + random() * 0.9,
        height * (0.35 + random() * 0.65),
        1.2 + random() * 0.9,
      );
      placed.push({ x, z, matrix: matrix.setPosition(x, 0, z) });
    }
  }
  const stone = paint.material("#f4f4f6", "#1b1b1f", { roughness: 0.55, shine: [0.47, 0.71] });
  const block = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const buildings = new InstancedMesh(block, stone, placed.length);
  placed.forEach(({ matrix }, i) => buildings.setMatrixAt(i, matrix));
  buildings.castShadow = true;
  buildings.receiveShadow = true;
  city.add(buildings);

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
  tower.position.set(CN_TOWER[0], 0, CN_TOWER[1]);
  tower.scale.setScalar(0.55);
  city.add(tower);

  return city;
}
