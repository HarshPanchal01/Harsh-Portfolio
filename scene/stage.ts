// Owns the canvas, the camera and the drawing. The map and the projects are two
// separate scenes that share them, and only one is drawn at a time. It's told
// where the scroll is, and draws only while something is still changing.

import {
  BackSide,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from "three";
import { projects } from "@/content/site";
import { createDesk } from "./desk";
import { createPaint } from "./paint";
import type { Free, View } from "./plan";
import { createPictureLoader } from "./screen";
import { createWorld } from "./world";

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
  /** Which stop of the map, as in world.pose() */
  stop: number;
  /** -0.5 to 0.5 while a stop is on screen, for a little movement */
  drift: number;
  /** Which project's device to show instead of the map */
  project: number | null;
  /** How far that device has opened or turned, from 0 to 1 */
  turn: number;
};

/** Fails if the browser can't run 3D. `calm` is the visitor's reduced motion setting. */
export function createStage(canvas: HTMLCanvasElement, calm: MediaQueryList) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  const camera = new PerspectiveCamera(26, 1, 0.5, 600);
  const paint = createPaint(photographStudio(renderer));
  const world = createWorld(paint);
  const desk = createDesk(paint, createPictureLoader(renderer), () => wake());

  let width = 1;
  let height = 1;
  /** Whether the words go below the picture, and the space they leave on each screen */
  let tall = false;
  let free: Free[] = [];
  let sharpness = 1;
  /** How long frames have been taking lately, in seconds */
  let pace = 1 / 60;
  let ready = false;
  /** Nothing is drawn until show() says the stage is on screen. */
  let visible = false;
  let dark = false;
  let project: Place["project"] = null;
  /** Whether the scene that isn't showing can be rehearsed yet, or has been */
  let rehearsal: "waiting" | "ready" | "done" = "waiting";
  let frame = 0;
  let last = 0;

  // `goal` is where the scroll says things should be. `now` follows it
  // smoothly, so a mouse wheel's jumps turn into one movement.
  const goal = { stop: 0, drift: 0, turn: 0, night: 0, mouseX: 0, mouseY: 0 };
  const now = { ...goal };
  type Value = keyof typeof goal;
  const SPEED: Record<Value, number> = { stop: 7, drift: 7, turn: 7, night: 5, mouseX: 4, mouseY: 4 };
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
    camera.setViewOffset(width, height, -view.ox * width, -view.oy * height, width, height);
  };

  const draw = (project: Place["project"], turn: number) => {
    const aspect = width / height;
    const { scene, night } = project === null ? world : desk;
    paint.apply(now.night);
    night(now.night);
    point(
      project === null
        ? world.pose(now, rolledIn, { aspect, tall, free })
        : desk.pose(project, turn, { aspect, height, tall, free: free[free.length - projects.length + project] }),
    );
    renderer.render(scene, camera);
  };

  /**
   * The first time something is drawn is slow, because its shapes have to be
   * sent to the graphics chip. This gets that over with while nothing is
   * moving. The real picture is drawn on top before anyone can see it.
   */
  const rehearse = () => {
    rehearsal = "done";
    if (project === null) projects.forEach((_, i) => draw(i, 0.5));
    else draw(null, 0);
    draw(project, now.turn);
  };

  const size = () => {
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
    draw(project, now.turn);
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

  return {
    /**
     * Prepares the graphics chip without freezing the page, then starts
     * drawing from where the visitor is now.
     */
    async start() {
      const [first, second] = project === null ? [world, desk] : [desk, world];
      await renderer.compileAsync(first.scene, camera);
      Object.assign(now, goal);
      if (goal.stop > 0) rolledIn = 1;
      ready = true;
      wake();
      // The rest can follow once there's something to look at.
      desk.theme(dark);
      renderer.compileAsync(second.scene, camera).then(() => {
        rehearsal = "ready";
        wake();
      });
    },
    resize(newWidth: number, newHeight: number, newTall: boolean, newFree: Free[]) {
      width = newWidth;
      height = newHeight;
      tall = newTall;
      free = newFree;
      size();
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      // Changing the size clears the canvas, so draw again straight away.
      if (ready) draw(project, now.turn);
    },
    scrollTo(place: Place) {
      goal.stop = place.stop;
      goal.drift = place.drift;
      goal.turn = place.turn;
      // A new device starts where the scroll is, not where the last one was.
      if (place.project !== project) now.turn = place.turn;
      project = place.project;
      wake();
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
