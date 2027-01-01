import { BufferGeometry, Float32BufferAttribute, Vector2 } from "three";
import { clamp } from "./math";

export type Track = ReturnType<typeof layTrack>;

/** Joins corners into a track with rounded bends that trains can follow. */
export function layTrack(corners: [number, number][], radius = 7) {
  const points = roundCorners(corners.map(([x, z]) => new Vector2(x, z)), radius);

  // How far along the track each point is
  const distance = [0];
  for (let i = 1; i < points.length; i++) {
    distance.push(distance[i - 1] + points[i].distanceTo(points[i - 1]));
  }
  const length = distance[distance.length - 1];

  /** The point between two neighbours where `value` falls in a rising list. */
  const find = (value: number, list: (i: number) => number) => {
    let low = 0;
    let high = points.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (list(middle) <= value) low = middle;
      else high = middle;
    }
    return { low, t: clamp((value - list(low)) / (list(high) - list(low))) };
  };

  return {
    length,
    /** The place that is `along` from the start. In the result, y means z. */
    at(along: number, out: Vector2) {
      const { low, t } = find(along, (i) => distance[i]);
      return out.copy(points[low]).lerp(points[low + 1], t);
    },
    /** How far along the track x is. Tracks always run forwards, so there's only one answer. */
    distanceTo(x: number) {
      const { low, t } = find(x, (i) => points[i].x);
      return distance[low] + (distance[low + 1] - distance[low]) * t;
    },
  };
}

function roundCorners(corners: Vector2[], radius: number) {
  const points = [corners[0]];
  const towards = (from: Vector2, to: Vector2) =>
    from.clone().add(to.clone().sub(from).setLength(radius));
  for (let i = 1; i < corners.length - 1; i++) {
    const corner = corners[i];
    const start = towards(corner, corners[i - 1]);
    const end = towards(corner, corners[i + 1]);
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const a = start.clone().lerp(corner, t);
      const b = corner.clone().lerp(end, t);
      points.push(a.lerp(b, t));
    }
  }
  points.push(corners[corners.length - 1]);
  return points;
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
export function ribbon(track: Track) {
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
      position.push(here.x - forward.y * side, height, here.y + forward.x * side);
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
