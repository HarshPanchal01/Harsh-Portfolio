// The first two screens: a train on Line 1, and then the whole line from above,
// with every stop where it really is. Both are one place, so scrolling can pull
// the camera back from one to the other.

import {
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Fog,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Shape,
  Vector2,
} from "three";
import { stops } from "@/content/line-1";
import { jobs, line } from "@/content/site";
import { createBackdrop } from "./backdrop";
import { createCity } from "./city";
import { clamp, mix, softer } from "./math";
import type { Paint } from "./paint";
import { solid } from "./shapes";
import { LINE_1, SHORE } from "./toronto";
import { layTrack, ribbon } from "./track";
import type { TrainYard } from "./train";
import { BAR, fit, type Free, type View } from "./view";

/** The train is drawn larger than life here, so it can be seen from above. */
const SCALE = 1.25;
/** The line is a little wider too. */
const WIDTH = 1.35;
/** How far the line goes on past its end on the opening screen */
const BEYOND = 260;
/** The stretch where the page opens, because it's the straightest */
const OPENING = ["York Mills", "Lawrence"];
/** How much of the window the opening train needs above its middle */
const ABOVE = 0.12;
/** In a window less wide than this for its height, the camera stands back to fit the train in. */
const WIDE = 1.7;

/** The shape of the window, and the space that the words leave */
export type Room = {
  width: number;
  height: number;
  /** Narrow or upright, so the words go above or below the picture */
  tall: boolean;
};

/** A stop, for putting its name on the map */
export type Spot = { name: string; x: number; z: number; /** Names go on the outside of the U. */ east: boolean };

export function createMap(paint: Paint, yard: TrainYard) {
  const { scene, sun, night } = createBackdrop(paint, { sun: [-50, 110, 60], reach: 130 });
  sun.shadow.camera.far = 320;
  const fog = new Fog("#ffffff", 60, 150);
  paint.tint(fog.color, "#ffffff", "#000000");
  scene.fog = fog;

  const track = layTrack(LINE_1);
  const gloss = paint.lamp(line.color, line.color, 0.22, {
    roughness: 0.83,
    clearcoat: 0.08,
    clearcoatRoughness: 0.25,
    side: DoubleSide,
    shine: [0.24, 0.46],
  });
  const train = yard.build(track, { scale: SCALE });
  scene.add(solid(ribbon(track, WIDTH), gloss), train.group);

  // On the opening screen the line seems to go on for ever. This piece past its
  // end draws back before the whole map can be seen.
  const [end, inwards] = LINE_1;
  const beyond = solid(ribbon(layTrack([[0, 0], [BEYOND, 0]]), WIDTH), gloss);
  beyond.position.set(end[0], 0, end[1]);
  beyond.rotation.y = Math.atan2(inwards[1] - end[1], end[0] - inwards[0]);
  scene.add(beyond);

  // The line goes down one side of downtown and up the other, and the turn is
  // at its lowest stop.
  const lowest = stops.reduce((low, stop, i) => (stop.z > stops[low].z ? i : low), 0);
  const spots = stops.map(({ name, x, z }, i) => {
    const { along } = track.nearest(x, z);
    const on = track.at(along, new Vector2());
    return { name, along, x: on.x, z: on.y, east: i <= lowest };
  });
  const find = (name: string) => spots.find((spot) => spot.name === name)!;

  // A white dot with a dark edge at every stop, larger at the ones with a job
  const edge = paint.material("#1d1d1f", "#050506", { roughness: 0.4, shine: [0.9, 0.27] });
  const white = paint.lamp("#ffffff", "#ffffff", 0.75, { roughness: 0.4, shine: [0.2, 0.3] });
  const dots = new Group();
  const isWork = ({ name }: Spot) => jobs.some((job) => job.stop === name);
  for (const [places, radius] of [
    [spots.filter((spot) => !isWork(spot)), 0.82],
    [spots.filter(isWork), 1.9],
  ] as const) {
    for (const [size, height, material] of [[radius, 0.36, edge], [radius * 0.68, 0.4, white]] as const) {
      const shape = new CylinderGeometry(size, size, height, 32).translate(0, height / 2, 0);
      const dot = new InstancedMesh(shape, material, places.length);
      places.forEach(({ x, z }, i) => dot.setMatrixAt(i, new Matrix4().makeTranslation(x, 0.02, z)));
      dot.castShadow = true;
      dots.add(dot);
    }
  }
  const city = createCity(paint, track, spots.filter(isWork));
  scene.add(dots, city, lake(paint));

  // Where the opening train stands, and which way it faces
  const [from, to] = OPENING.map((name) => find(name).along);
  const start = mix(from, to, 0.42);
  const first = find(jobs[0].stop);
  const here = track.at(start, new Vector2());
  const facing = track.at(start + 5, new Vector2()).sub(track.at(start - 5, new Vector2()));
  const heading = Math.atan2(facing.x, facing.y);
  const ahead = (forwards: number, right: number) => ({
    x: here.x + (Math.sin(heading) * forwards - Math.cos(heading) * right) * SCALE,
    z: here.y + (Math.cos(heading) * forwards + Math.sin(heading) * right) * SCALE,
  });
  const outline = LINE_1.map(([x, z]): [number, number, number] => [x, 0, z]);

  return {
    scene,
    spots: spots as Spot[],

    night(dark: number) {
      night(dark);
    },

    /**
     * Arranges everything for a place in the scroll, and returns where the
     * camera should be.
     *
     * stop: 0 is the opening and 1 is the whole line. At 1.5 the camera has
     *       dropped to the first job's stop, where the station takes over.
     * drift: -0.5 to 0.5 while a screen is showing, for a little movement.
     * rolledIn: 0 to 1 as the page opens and the train arrives.
     * free: the space that the words leave on each of the two screens.
     * station: the view that comes next.
     */
    pose(
      { stop, drift }: { stop: number; drift: number },
      rolledIn: number,
      { width, height, tall }: Room,
      free: Free[],
      station: View,
    ): View {
      const aspect = width / height;
      const opening: View = tall
        ? { ...ahead(1.5, 0.2), y: 0.9, az: heading - 0.45, el: 0.15, d: 35 * SCALE, ox: 0, oy: 0.14 }
        : { ...ahead(-1.4, 0.2), y: 0.9, az: heading - 0.59, el: 0.13, d: 23 * SCALE * Math.max(1, WIDE / aspect), ox: 0, oy: 0.2 };
      // In a small window the words need more of it, so the train moves down.
      opening.oy = Math.max(opening.oy, free[0].top + ABOVE - 0.5);

      // The names need room on both sides, and so do the cards. The window has
      // to be wide for that, so a phone only shows the cards.
      const named = width >= 700;
      const whole = fit(
        outline,
        { az: 0, el: 1.02 },
        {
          left: (tall ? 0 : free[1].left) + (named ? (tall ? 205 : 170) : 30) / width,
          right: 1 - (named ? 250 : 165) / width,
          top: tall ? free[1].top + 40 / height : (BAR + 14) / height,
          bottom: 1 - 70 / height,
        },
        aspect,
      );
      const close: View = { ...station, x: first.x, y: 0, z: first.z, el: 0.5, d: 60 };

      const t = softer(clamp(stop));
      const dive = softer(clamp((stop - 1) * 2));
      const view = dive > 0 ? travel(whole, close, dive) : travel(opening, whole, t);
      view.az += drift * (stop < 0.5 ? 0.16 : 0.05);

      const away = (1 - rolledIn) ** 3 * 24 * SCALE;
      const moved = mix(start, mix(from, to, 0.75), t);
      train.moveTo(mix(moved, first.along, dive) + (stop < 0.5 ? drift * 1.6 : 0) - away);

      // The stops and the city rise as the camera pulls back.
      const risen = Math.max(0.001, softer(clamp((stop - 0.15) / 0.75)));
      const drawnBack = 1 - softer(clamp(stop / 0.6));
      beyond.visible = drawnBack > 0.001;
      beyond.scale.x = Math.max(0.001, drawnBack);
      for (const group of [dots, city]) {
        group.visible = risen > 0.001;
        group.scale.y = risen;
      }

      fog.near = view.d + 60;
      fog.far = view.d + 190;
      return view;
    },
  };
}

/**
 * Moves between two views at very different distances. The way the camera points
 * changes evenly, but each step away is a bit larger than the last, and what
 * it's looking at only slides across as fast as it can be seen to.
 */
function travel(from: View, to: View, t: number): View {
  const d = from.d * (to.d / from.d) ** t;
  const slid = (d - from.d) / (to.d - from.d);
  return {
    x: mix(from.x, to.x, slid),
    y: mix(from.y, to.y, slid),
    z: mix(from.z, to.z, slid),
    az: mix(from.az, to.az, t),
    el: mix(from.el, to.el, t),
    d,
    ox: mix(from.ox, to.ox, t),
    oy: mix(from.oy, to.oy, t),
  };
}

/** Lake Ontario, flat and just under the floor */
function lake(paint: Paint) {
  const shore = layTrack(SHORE);
  const outline = new Shape();
  const at = new Vector2();
  outline.moveTo(SHORE[0][0], -SHORE[0][1]);
  for (let along = 0; along < shore.length; along += 1.5) {
    shore.at(along, at);
    outline.lineTo(at.x, -at.y);
  }
  outline.lineTo(900, -900);
  outline.lineTo(-900, -900);
  const water = new MeshBasicMaterial();
  paint.tint(water.color, "#e9f2f8", "#0b1420");
  const mesh = new Mesh(new ExtrudeGeometry(outline, { depth: 0.02, bevelEnabled: false }), water);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.14;
  return mesh;
}
