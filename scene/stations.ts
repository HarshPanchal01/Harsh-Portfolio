// One small model of a station for every stop with a job. They stand in a row,
// in the order the line really reaches them, and the train runs between them.
// A new job in content/site.ts gets its station, train and camera from here.

import {
  DoubleSide,
  Fog,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  type BufferGeometry,
  type Material,
} from "three";
import { stops } from "@/content/line-1";
import { jobs, line } from "@/content/site";
import { createBackdrop } from "./backdrop";
import type { Room } from "./map";
import { clamp, mix, softer } from "./math";
import type { Paint } from "./paint";
import { boxes, slab, solid, type Box } from "./shapes";
import { layTrack, ribbon } from "./track";
import { TRAIN, type TrainYard } from "./train";
import { BAR, fit, type Free, type Point, type View } from "./view";
import { lettering, painting } from "./words";

/** From the middle of one station to the next */
const SPACING = 46;
/** A station's length, the height of its wall, and where the wall and the track are */
const LENGTH = 17;
const WALL = 4.9;
const WALL_Z = -0.85;
const TRACK_Z = 0.19;
const SCALE = 1.05;
/** How far away the train starts before the first stop, and ends after the last */
const AWAY = 60;
/** The camera looks from a little to one side, and can't be turned past the wall's ends. */
const SIDEWAYS = 0.5;
const MOST_TURN = 1.15;
const CORNERS: Point[] = [-1, 1].flatMap((x) =>
  [-0.3, WALL + 0.2].flatMap((y) => [WALL_Z - 0.3, 4.8].map((z): Point => [x * (LENGTH / 2 + 0.25), y, z])),
);

export function createStations(paint: Paint, yard: TrainYard) {
  const { scene, sun, night } = createBackdrop(paint, { sun: [14, 21, 24], reach: 26 });
  const fog = new Fog("#ffffff", 60, 150);
  paint.tint(fog.color, "#ffffff", "#000000");
  scene.fog = fog;

  const names = stops.map(({ name }) => name).filter((name) => jobs.some((job) => job.stop === name));
  const gloss = paint.lamp(line.color, line.color, 0.22, { roughness: 0.83, side: DoubleSide, shine: [0.24, 0.46] });
  const build = createBuilder(paint, gloss);
  const stations = names.map((name, i) => {
    const group = build(name);
    group.position.x = i * SPACING;
    scene.add(group);
    return group;
  });

  /** Where each job's station is, and which side the camera sees it from */
  const visits = jobs.map(({ stop }, i) => {
    // A stop that comes up again is seen from its other side.
    const before = jobs.slice(0, i).filter((job) => job.stop === stop).length;
    return { x: names.indexOf(stop) * SPACING, side: before % 2 ? -1 : 1 };
  });
  const last = visits.length - 1;

  const first = -2 * AWAY;
  const track = layTrack([[first, TRACK_Z], [names.length * SPACING + 2 * AWAY, TRACK_Z]]);
  const train = yard.build(track, { scale: SCALE });
  // The line between two stations, which grows ahead of the train and is
  // cleared away behind it
  const between = solid(ribbon(layTrack([[0, TRACK_Z], [1, TRACK_Z]])), gloss);
  scene.add(train.group, between);

  // Warm light from the open doors, on the platform in front of each
  const beams = doorLight();
  scene.add(beams);

  const lamps = [-5, 0, 5].map((x) => {
    const lamp = new PointLight("#ffe9c2", 0, 14, 1.6);
    scene.add(lamp);
    return { lamp, x };
  });

  let room: Room = { width: 1, height: 1, tall: false };
  let views: ReturnType<typeof fit>[] = [];

  const showLine = (from: number, to: number) => {
    between.visible = to - from > 0.01;
    between.position.x = from;
    between.scale.x = to - from;
  };

  return {
    scene,

    night(dark: number) {
      night(dark);
      for (const { lamp } of lamps) lamp.intensity = 15 * dark;
    },

    /** Works out the camera for each job. `free` is the space that its words leave. */
    resize(newRoom: Room, free: Free[]) {
      room = newRoom;
      const { width, height, tall } = room;
      views = visits.map(({ x, side }, i) => {
        const area = tall
          ? { left: 0.02, right: 0.98, top: BAR / height, bottom: free[i].bottom - 64 / height }
          : { left: free[i].left + 0.012, right: 0.98, top: BAR / height, bottom: 0.96 };
        const view = fit(CORNERS, { az: SIDEWAYS * side, el: 0.25 }, area, width / height);
        return { ...view, x: view.x + x };
      });
      return views;
    },

    /**
     * Arranges everything for a place in the scroll, and returns where the
     * camera should be.
     *
     * job: 0 is the first job and 1 is the second. At -0.5 the train is still
     *      on its way to the first, and half past the last it has left.
     * turn: how far the visitor has turned the station.
     * doors: 0 to 1 as the train's doors open.
     */
    pose({ job, drift, turn, doors }: { job: number; drift: number; turn: number; doors: number }): View {
      const from = clamp(Math.floor(job), 0, last);
      const to = Math.min(from + 1, last);
      const t = softer(clamp(job - from));
      const a = visits[from];
      const b = visits[to];

      // The train, and the line under it
      const [start, end] = job < 0 ? [a.x - AWAY, a.x] : job > last ? [a.x, a.x + AWAY] : [a.x, b.x];
      const part = job < 0 ? clamp(job + 1) : clamp(job - from);
      const x = mix(start, end, softer(part));
      train.moveTo(x - 0.4 * a.side * (1 - t) - 0.4 * b.side * t - first);
      train.openDoors(doors);
      yard.light(doors);
      const forwards = Math.sign(end - start);
      const edge = LENGTH / 2 - 0.1;
      const gap = Math.abs(end - start) - LENGTH;
      if (gap > 0) {
        const head = start + forwards * (edge + (gap + 0.2) * softer(clamp(part * 2)));
        const tail = start + forwards * (edge + (gap + 0.2) * softer(clamp(part * 2 - 1)));
        showLine(Math.min(head, tail), Math.max(head, tail));
      } else {
        showLine(0, 0);
      }

      const view: View = { ...views[from] };
      for (const key of ["x", "y", "z", "az", "el", "d", "ox", "oy"] as const) {
        view[key] = mix(views[from][key], views[to][key], t);
      }
      // Rise a little on the way between stations.
      view.d += Math.sin(Math.PI * t) * 9;
      view.az = clamp(view.az + turn, -MOST_TURN, MOST_TURN) + drift * 0.1;

      // Only what the camera can see, so the next station isn't there early
      const middle = a.x === b.x ? a.x : mix(a.x, b.x, t);
      stations.forEach((station) => (station.visible = Math.abs(station.position.x - middle) < SPACING - 1));

      const side = mix(a.side, b.side, t);
      sun.position.x = middle + 14 * side;
      sun.target.position.x = middle;
      for (const { lamp, x } of lamps) lamp.position.set(middle + x, 4.4, 1.1);
      beams.position.x = x - 0.4 * a.side;
      beams.visible = doors > 0.01;
      beams.material.opacity = doors;
      fog.near = view.d + 30;
      fog.far = view.d + 110;
      return view;
    },

    /** The train and the whole station at a job, as [lowest, highest] corners */
    bounds(job: number) {
      const { x } = visits[clamp(Math.round(job), 0, last)];
      const half = (TRAIN * SCALE) / 2;
      return {
        train: [[x - half - 0.4, 0.3, TRACK_Z - 0.55], [x + half + 0.4, 1.9, TRACK_Z + 0.6]],
        station: [[x - LENGTH / 2, -0.3, WALL_Z - 0.3], [x + LENGTH / 2, WALL + 0.2, 4.8]],
      } as { train: [Point, Point]; station: [Point, Point] };
    },
  };
}

/** Makes the parts once. The function it returns puts together a station. */
function createBuilder(paint: Paint, gloss: Material) {
  const wallPaint = paint.material("#dcdce0", "#2a2a2e", { roughness: 0.6, shine: [0.3, 0.5] });
  const roofPaint = paint.material("#c4c4ca", "#2a2a2e", { roughness: 0.6, shine: [0.22, 0.5] });
  const rim = paint.material("#1d1d1f", "#0c0c0e", { roughness: 0.4, metalness: 0.3, shine: [0.9, 0.5] });
  const floor = paint.material("#f1f1f3", "#3a3a3e", { roughness: 0.35, clearcoat: 0.5, shine: [0.18, 0.45] });
  const wood = paint.material("#c98d4e", "#8a5f33", { roughness: 0.6, shine: [0.3, 0.3] });
  const band = paint.lamp(line.color, line.color, 0.34, { roughness: 0.35, shine: [0.2, 0.3] });
  const warning = paint.lamp("#ffd21f", "#ffd21f", 0.16, { roughness: 0.6, shine: [0.2, 0.3] });
  const tube = new MeshBasicMaterial({ color: "#fff6e0" });

  // One tile, repeated across the wall
  const tile = painting(136, 98, (c) => {
    c.fillStyle = "#f7f5ee";
    c.fillRect(0, 0, 136, 98);
    c.strokeStyle = "#dcd8cb";
    c.lineWidth = 6;
    c.strokeRect(0, 0, 136, 98);
  });
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.repeat.set(50, 20);
  const look = { roughness: 0.35, shine: [0, 0] as [number, number], map: tile, emissiveMap: tile };
  const tiles = paint.lamp("#ffffff", "#ffffff", 0.34, look, "#d3cfc4");

  const wall = new PlaneGeometry(LENGTH, WALL).translate(0, WALL / 2, WALL_Z + 0.005);
  const plate = new PlaneGeometry(16, 1.9).translate(0, 2.9, WALL_Z + 0.012);
  const benches = [-5.4, 1.2];
  const ends = [-1, 1].map((side): Box => [0.02, 0.27, 0.9, side * (LENGTH / 2 - 0.01), 0.135, TRACK_Z]);
  const parts: [BufferGeometry, Material, boolean][] = [
    [slab(LENGTH + 0.5, 6.1, 0.3, 0.5, 0.05, 16).translate(0, -0.3, 1.75), rim, true],
    // The platform, the wall and the roof
    [boxes([[LENGTH, 0.46, 3.7, 0, 0.23, 2.65]]), floor, true],
    [boxes([[LENGTH, WALL, 0.24, 0, WALL / 2, WALL_Z - 0.12]]), wallPaint, true],
    [boxes([[LENGTH + 0.1, 0.2, 1.1, 0, WALL + 0.1, WALL_Z + 0.28]]), roofPaint, true],
    [boxes([-6, -2, 2, 6].map((x): Box => [3, 0.05, 0.2, x, WALL - 0.03, WALL_Z + 0.55])), tube, false],
    [wall, tiles, false],
    [boxes([[LENGTH, 0.225, 0.01, 0, 4.2, WALL_Z + 0.01]]), band, false],
    // The line through the station, and the strip along the platform's edge
    [ribbon(layTrack([[-LENGTH / 2, TRACK_Z], [LENGTH / 2, TRACK_Z]])), gloss, true],
    [boxes(ends), gloss, false],
    [boxes([[LENGTH, 0.03, 0.42, 0, 0.47, 1.03]]), warning, false],
    [boxes(benches.map((x): Box => [2.2, 0.08, 0.5, x, 0.86, 3.3])), wood, true],
    [boxes(benches.flatMap((x) => [-0.85, 0.85].map((leg): Box => [0.08, 0.4, 0.44, x + leg, 0.65, 3.3]))), rim, true],
  ];

  return (name: string) => {
    const station = new Group();
    for (const part of parts) station.add(solid(...part));
    const words = painting(2048, 243, (c) => lettering(c, name, { size: 210, spacing: -0.028, color: "#1d1d1f" }));
    const ink = new MeshBasicMaterial({ map: words, transparent: true, depthWrite: false });
    station.add(new Mesh(plate, ink));
    return station;
  };
}

/** Light falling out of every door, fading across the platform */
function doorLight() {
  const fading = painting(128, 256, (c) => {
    const glow = c.createLinearGradient(0, 0, 0, 256);
    glow.addColorStop(0, "rgba(255, 205, 120, 0.85)");
    glow.addColorStop(1, "rgba(255, 205, 120, 0)");
    c.fillStyle = glow;
    c.beginPath();
    c.moveTo(38, 0);
    c.lineTo(90, 0);
    c.lineTo(128, 256);
    c.lineTo(0, 256);
    c.fill();
  });
  const beam = new PlaneGeometry(1.15, 1.9).rotateX(-Math.PI / 2);
  const material = new MeshBasicMaterial({ map: fading, transparent: true, depthWrite: false });
  const places = [-1, 0, 1].flatMap((car) => [-1.45, 0, 1.45].map((door) => (car * 4.82 + door) * SCALE));
  const beams = new InstancedMesh(beam, material, places.length);
  places.forEach((x, i) => beams.setMatrixAt(i, new Matrix4().makeTranslation(x, 0.492, 1.75)));
  return beams;
}
