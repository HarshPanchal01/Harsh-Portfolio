// Owns the canvas, the camera and the drawing. The map, the stations and the
// projects are separate scenes that share them, and only one is drawn at a time.
// It's told where the scroll is, and draws only while something is changing.

import {
  BackSide,
  Box3,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { jobs, line, projects } from "@/content/site";
import { createDesk } from "./desk";
import type { ToWindow } from "./labels";
import { createMap, type Room } from "./map";
import { clamp } from "./math";
import { createPaint } from "./paint";
import { createPictureLoader } from "./screen";
import { createStations } from "./stations";
import { createTrainYard } from "./train";
import { LENS, type Free, type View } from "./view";

export type Stage = ReturnType<typeof createStage>;

/**
 * A computer without a graphics chip can take too long over each frame. When
 * frames take longer than `SLOW` seconds, the picture gets less sharp, down to
 * `LEAST`, until it keeps up. Phones saving battery run at 30 frames a second,
 * and that's fine, so they stay sharp.
 */
const SLOW = 1 / 27;
const LEAST = 0.5;
/** More pixels than this, on a 4K screen, are too many for a built-in chip. */
const MOST_PIXELS = 4_500_000;

/** What should be on screen. */
export type Place = {
  /**
   * Which screen, counting from 0: the opening, the whole map, one for each job,
   * then one for each project. 2.5 is halfway between the first two jobs.
   */
  at: number;
  /** -0.5 to 0.5 while a screen stays put, for a little movement */
  drift: number;
  /** How far a project's device has opened or turned, from 0 to 1 */
  open: number;
};

/** The first screen with a job on it, and the first with a project */
const JOBS = 2;
const PROJECTS = JOBS + jobs.length;

/** A scene, or the number of a project, because each one counts as its own */
type Showing = "map" | "stations" | number;

const sceneAt = (at: number): Showing =>
  at < JOBS - 0.5 ? "map" : at < PROJECTS - 0.5 ? "stations" : Math.round(at) - PROJECTS;

/**
 * Fails if the browser can't run 3D. `calm` is the visitor's reduced motion
 * setting. `mapDrawn` is called each time the map is, to move its names.
 */
export function createStage(canvas: HTMLCanvasElement, calm: MediaQueryList, mapDrawn: (toWindow: ToWindow) => void) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  const camera = new PerspectiveCamera(LENS, 1, 0.5, 1200);
  const paint = createPaint(photographStudio(renderer));
  const yard = createTrainYard(paint, line.color);
  const map = createMap(paint, yard);
  const stations = createStations(paint, yard);
  const desk = createDesk(paint, createPictureLoader(renderer), () => wake());

  let room: Room = { width: 1, height: 1, tall: false };
  /** The space that the words leave on each screen */
  let free: Free[] = [];
  /** The camera at the first job, which the map leads to */
  let firstStation: View;
  let sharpness = 1;
  /** How long frames have been taking lately, in seconds */
  let pace = 1 / 60;
  let ready = false;
  /** Nothing is drawn until show() says the stage is on screen. */
  let visible = false;
  let dark = false;
  let showing = sceneAt(0);
  /** Whether the scenes that aren't showing can be rehearsed yet, or have been */
  let rehearsal: "waiting" | "ready" | "done" = "waiting";
  let frame = 0;
  let last = 0;

  // `goal` is where the scroll says things should be. `now` follows it
  // smoothly, so a mouse wheel's jumps turn into one movement.
  const goal = { at: 0, drift: 0, open: 0, turn: 0, doors: 0, night: 0, mouseX: 0, mouseY: 0 };
  const now = { ...goal };
  type Value = keyof typeof goal;
  const SPEED: Record<Value, number> = { at: 7, drift: 7, open: 7, turn: 12, doors: 6, night: 5, mouseX: 4, mouseY: 4 };
  let rolledIn = calm.matches ? 1 : 0;

  const point = (view: View) => {
    const az = view.az + now.mouseX * 0.05;
    const el = view.el - now.mouseY * 0.025;
    camera.position.set(
      view.x + view.d * Math.cos(el) * Math.sin(az),
      view.y + view.d * Math.sin(el),
      view.z + view.d * Math.cos(el) * Math.cos(az),
    );
    camera.lookAt(view.x, view.y, view.z);
    const { width, height } = room;
    camera.setViewOffset(width, height, -view.ox * width, -view.oy * height, width, height);
  };

  const at = new Vector3();
  const toWindow: ToWindow = (x, y, z) => {
    at.set(x, y, z).project(camera);
    return { x: (at.x / 2 + 0.5) * room.width, y: (0.5 - at.y / 2) * room.height };
  };

  /** Draws one screen. Its scene is given because it can lag behind the scroll. */
  const draw = (which: Showing, place: Pick<typeof now, "at" | "open">) => {
    paint.apply(now.night);
    const { drift, turn, doors } = now;
    if (which === "map") {
      map.night(now.night);
      // The two can be far apart after a jump, but the map has an end.
      const stop = clamp(place.at, 0, JOBS - 0.5);
      point(map.pose({ stop, drift }, rolledIn, room, free, firstStation));
      renderer.render(map.scene, camera);
      mapDrawn(toWindow);
    } else if (which === "stations") {
      stations.night(now.night);
      const job = clamp(place.at, JOBS - 0.5, PROJECTS - 0.5) - JOBS;
      point(stations.pose({ job, drift, turn, doors }));
      renderer.render(stations.scene, camera);
    } else {
      desk.night(now.night);
      const { width, height, tall } = room;
      point(desk.pose(which, place.open, { aspect: width / height, height, tall, free: free[PROJECTS + which] }));
      renderer.render(desk.scene, camera);
    }
  };

  /**
   * The first time something is drawn is slow, because its shapes have to be
   * sent to the graphics chip. This gets that over with while nothing is
   * moving. The real picture is drawn on top before anyone can see it.
   */
  const rehearse = () => {
    rehearsal = "done";
    if (showing !== "map") draw("map", { at: 1, open: 0 });
    if (showing !== "stations") jobs.forEach((_, i) => draw("stations", { at: JOBS + i, open: 0 }));
    projects.forEach((_, i) => {
      if (showing !== i) draw(i, { at: PROJECTS + i, open: 0.5 });
    });
    draw(showing, now);
  };

  const size = () => {
    const { width, height } = room;
    const enough = Math.sqrt(MOST_PIXELS / (width * height));
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, enough) * sharpness);
    renderer.setSize(width, height, false);
  };

  /** Trades sharpness for speed if this computer is struggling. */
  const keepUp = (seconds: number) => {
    pace += (seconds - pace) * 0.05;
    if (pace < SLOW || sharpness === LEAST) return;
    sharpness = Math.max(LEAST, sharpness * 0.75);
    pace = 1 / 60;
    size();
  };

  const step = (time: number) => {
    frame = 0;
    const seconds = Math.min(0.1, (time - last) / 1000);
    last = time;
    keepUp(seconds);
    let moving = false;
    for (const key of Object.keys(goal) as Value[]) {
      const left = goal[key] - now[key];
      if (calm.matches || Math.abs(left) < 0.0004) {
        now[key] = goal[key];
      } else {
        now[key] += left * (1 - Math.exp(-seconds * SPEED[key]));
        moving = true;
      }
    }
    if (rolledIn < 1) {
      rolledIn = calm.matches ? 1 : Math.min(1, rolledIn + seconds / 2.2);
      moving = true;
    }
    draw(showing, now);
    if (moving) wake(time);
    else if (rehearsal === "ready") rehearse();
  };

  const wake = (time = performance.now()) => {
    if (frame || !ready || !visible) return;
    last = time;
    frame = requestAnimationFrame(step);
  };

  const restored = () => {
    paint.setStudio(photographStudio(renderer));
    wake();
  };
  canvas.addEventListener("webglcontextrestored", restored);

  const ray = new Raycaster();

  return {
    /** The stops on the map, for their names */
    spots: map.spots,
    /**
     * Prepares the graphics chip without freezing the page, then starts
     * drawing from where the visitor is now.
     */
    async start() {
      const first = showing === "map" ? map : showing === "stations" ? stations : desk;
      const others = [map, stations, desk].filter((one) => one !== first);
      await renderer.compileAsync(first.scene, camera);
      Object.assign(now, goal);
      if (goal.at > 0) rolledIn = 1;
      ready = true;
      wake();
      // The rest can follow once there's something to look at.
      desk.theme(dark);
      Promise.all(others.map(({ scene }) => renderer.compileAsync(scene, camera))).then(() => {
        rehearsal = "ready";
        wake();
      });
    },
    /** Returns where the first station is in the window, as parts of its size. */
    resize(newRoom: Room, newFree: Free[]) {
      room = newRoom;
      free = newFree;
      size();
      camera.aspect = room.width / room.height;
      camera.updateProjectionMatrix();
      const [station] = stations.resize(room, free.slice(JOBS, PROJECTS));
      firstStation = station;
      // Changing the size clears the canvas, so draw again straight away.
      if (ready) draw(showing, now);
      return { middle: 0.5 + station.ox, bottom: station.lowest };
    },
    scrollTo(place: Place) {
      Object.assign(goal, place);
      // A new scene starts where the scroll is, not where the last one was.
      const next = sceneAt(place.at);
      if (next !== showing) Object.assign(now, place);
      showing = next;
      wake();
    },
    /** How far a visitor has turned the station, and turning it */
    turned: () => goal.turn,
    turnTo(turn: number) {
      goal.turn = clamp(turn, -1.7, 1.7);
      wake();
    },
    doorsOpen: () => goal.doors === 1,
    openDoors(open: boolean) {
      goal.doors = open ? 1 : 0;
      wake();
    },
    /** What's at a place in the window, in CSS pixels */
    under(x: number, y: number): "train" | "station" | null {
      if (showing !== "stations") return null;
      ray.setFromCamera(new Vector2((x / room.width) * 2 - 1, 1 - (y / room.height) * 2), camera);
      const { train, station } = stations.bounds(now.at - JOBS);
      const hit = ([low, high]: typeof train) => ray.ray.intersectsBox(new Box3(new Vector3(...low), new Vector3(...high)));
      return hit(train) ? "train" : hit(station) ? "station" : null;
    },
    /** Where the mouse is, from -1 to 1. The camera leans a little towards it. */
    lookAt(x: number, y: number) {
      if (calm.matches) return;
      goal.mouseX = x;
      goal.mouseY = y;
      wake();
    },
    theme(isDark: boolean) {
      dark = isDark;
      goal.night = dark ? 1 : 0;
      if (ready) desk.theme(dark);
      wake();
    },
    /** Skips to the end of any movement. */
    jump() {
      Object.assign(now, goal);
      rolledIn = 1;
      wake();
    },
    show(on: boolean) {
      visible = on;
      if (on) wake();
    },
    dispose() {
      visible = false;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextrestored", restored);
      renderer.dispose();
    },
  };
}

/** A grey room with bright panels, kept as a picture for shiny parts to reflect. */
function photographStudio(renderer: WebGLRenderer) {
  const room = new Scene();
  const walls = new MeshBasicMaterial({ color: new Color(0.42, 0.42, 0.43), side: BackSide });
  room.add(new Mesh(new SphereGeometry(60, 24, 12), walls));
  const panel = (width: number, height: number, x: number, y: number, z: number, brightness: number) => {
    const color = new Color().setScalar(brightness);
    const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color, side: DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(34, 12, 0, 26, 6, 5);
  panel(10, 26, 30, 10, 14, 3.2);
  panel(8, 26, -30, 8, 10, 2.2);
  panel(50, 5, 0, 7, -34, 2.6);
  const camera = new PMREMGenerator(renderer);
  const picture = camera.fromScene(room, 0.035).texture;
  camera.dispose();
  return picture;
}
