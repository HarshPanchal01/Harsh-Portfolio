import { BufferGeometry, Float32BufferAttribute, Vector2 } from "three";
import { clamp } from "./math";

export type Track = ReturnType<typeof layTrack>;

/** Joins points into a track with smooth bends that trains can follow. */
export function layTrack(corners: [number, number][]) {
  const points = smooth(corners.map(([x, z]) => new Vector2(x, z)));

  // How far along the track each point is
  const distance = [0];
  for (let i = 1; i < points.length; i++) {
    distance.push(distance[i - 1] + points[i].distanceTo(points[i - 1]));
  }
  const length = distance[distance.length - 1];

  /** The place that is `along` from the start. In the result, y means z. */
  const at = (along: number, out: Vector2) => {
    let low = 0;
    let high = points.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (distance[middle] <= along) low = middle;
      else high = middle;
    }
    const t = clamp((along - distance[low]) / (distance[high] - distance[low]));
    return out.copy(points[low]).lerp(points[high], t);
  };

  /** Places all the way along, close together */
  const samples = Array.from({ length: Math.ceil(length * 4) + 1 }, (_, i) => {
    const along = Math.min(length, i / 4);
    return { along, place: at(along, new Vector2()) };
  });

  return {
    length,
    at,
    /** How far along the track is nearest to a place, and how far away that is. */
    nearest(x: number, z: number) {
      let best = { along: 0, away: Infinity };
      for (const { along, place } of samples) {
        const away = Math.hypot(place.x - x, place.y - z);
        if (away < best.away) best = { along, away };
      }
      return best;
    },
  };
}

/** Cuts off every corner three times, which leaves a curve. */
function smooth(points: Vector2[]) {
  let line = points;
  for (let round = 0; round < 3; round++) {
    line = [
      line[0],
      ...line.slice(1).flatMap((to, i) => [line[i].clone().lerp(to, 0.25), line[i].clone().lerp(to, 0.75)]),
      line[line.length - 1],
    ];
  }
  return line;
}

/** The shape of a line if you cut across it, as [sideways, height]. */
const PROFILE = [
  [-0.46, 0],
  [-0.46, 0.2],
  [-0.42, 0.27],
  [-0.34, 0.3],
  [0.34, 0.3],
  [0.42, 0.27],
  [0.46, 0.2],
  [0.46, 0],
];

/** The coloured line itself: the profile, pulled along the track. */
export function ribbon(track: Track, width = 1) {
  const position: number[] = [];
  const index: number[] = [];
  const here = new Vector2();
  const before = new Vector2();
  const after = new Vector2();
  const steps = Math.ceil(track.length / 0.35);
  const across = PROFILE.length;

  for (let i = 0; i <= steps; i++) {
    const along = (i / steps) * track.length;
    track.at(along, here);
    const forward = track
      .at(along + 0.2, after)
      .sub(track.at(along - 0.2, before))
      .normalize();
    for (const [side, height] of PROFILE) {
      position.push(here.x - forward.y * side * width, height, here.y + forward.x * side * width);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < across - 1; j++) {
      const a = i * across + j;
      const b = a + across;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(position, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}
