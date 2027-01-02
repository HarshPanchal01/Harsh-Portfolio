import {
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape,
  Vector2,
  type BufferGeometry,
  type Material,
} from "three";
import { ends } from "@/content/line-1";
import type { Paint } from "./paint";
import { boxes, slab, solid, type Box } from "./shapes";
import type { Track } from "./track";
import { lettering, painting } from "./words";

/** One car's length, and the gap between two cars. */
const CAR = 4.6;
const GAP = 0.22;
/** The middle of a car to its side wall */
const SIDE = 0.475;
const DOORS = [-1.45, 0, 1.45];
const WINDOWS = [-2.0, -0.94, -0.5, 0.5, 0.94, 2.0];
const DOOR_HALVES = [-0.135, 0.135];
/** The width of half a door, and the gap between the two when they're shut */
const LEAF = 0.255;
const CRACK = 0.015;

/** How long a train is from end to end */
export const TRAIN = CAR * 3 + GAP * 2;

export type TrainYard = ReturnType<typeof createTrainYard>;

/** Makes the parts once, for every train to share. */
export function createTrainYard(paint: Paint, color: string) {
  const steel = paint.material("#f1f2f5", "#c6c9cf", { metalness: 0.72, roughness: 0.35, shine: [0.38, 0.4] });
  const doorSteel = paint.material("#ffffff", "#b9bcc3", { metalness: 0.6, roughness: 0.36, shine: [0.43, 0.39] });
  const black = paint.material("#0c0c0e", "#050506", { roughness: 0.16, clearcoat: 1, shine: [0.4, 0.66] });
  const dark = paint.material("#2a2b2f", "#111113", { roughness: 0.7, shine: [0.6, 0.33] });
  const glass = paint.lamp("#15171b", "#ffe3b0", 1.25, { roughness: 0.08, clearcoat: 1, shine: [1, 0.55] });
  const headlight = paint.lamp("#ffffff", "#fff4dc", 4, { roughness: 0.2, shine: [0.6, 0.33] });
  const stripeColor = paint.lamp(color, color, 0.35, { roughness: 0.3, clearcoat: 1, shine: [0.3, 0.33] });

  const bothSides = (make: (side: number) => Box[]) => [-1, 1].flatMap(make);
  /** The doors on the far side stay shut, so they're part of the body. */
  const shutDoors = (width: number, height: number, out: number, y: number) =>
    DOORS.flatMap((door) => DOOR_HALVES.map((half): Box => [0.014, height, width, SIDE + out, y, door + half]));

  const parts: [BufferGeometry, Material, boolean][] = [
    [shell(), steel, true],
    // The black band that the windows sit in
    [boxes(bothSides((side) => [[0.012, 0.44, CAR - 0.5, side * (SIDE - 0.008), 0.82, 0]])), black, false],
    // The gaps around the doors, the doors, then all the glass
    [boxes(bothSides((side) => DOORS.map((z): Box => [0.012, 0.9, 0.57, side * (SIDE - 0.006), 0.68, z]))), dark, false],
    [boxes(shutDoors(LEAF, 0.86, 0, 0.68)), doorSteel, false],
    [
      boxes([
        ...bothSides((side) =>
          WINDOWS.map((z): Box => [0.014, 0.3, Math.abs(z) > 1.5 ? 0.24 : 0.36, side * (SIDE - 0.002), 0.83, z]),
        ),
        ...shutDoors(0.15, 0.34, 0.01, 0.82),
      ]),
      glass,
      false,
    ],
    // The units on the roof, and everything under the floor
    [boxes([[0.5, 0.07, 1.1, 0, 1.31, -1.2], [0.5, 0.07, 1.1, 0, 1.31, 1.2]]), doorSteel, true],
    [boxes([[0.74, 0.2, CAR - 0.5, 0, 0.1, 0], [0.8, 0.16, 0.9, 0, 0.08, -1.5], [0.8, 0.16, 0.9, 0, 0.08, 1.5]]), dark, true],
  ];
  const stripe = boxes(bothSides((side) => [[0.014, 0.1, CAR - 0.1, side * (SIDE - 0.006), 0.37, 0]]));
  const link = boxes([[0.7, 0.92, 0.36, 0, 0.7, CAR / 2 + GAP / 2]]);

  // What shows through open doors: a warm inside with a pole in it
  const inside: [BufferGeometry, Material][] = [
    [boxes(DOORS.map((z): Box => [0.012, 0.86, 0.5, -(SIDE - 0.004), 0.68, z])), new MeshBasicMaterial({ color: "#ffe7bd" })],
    [boxes(DOORS.map((z): Box => [0.013, 0.16, 0.5, -(SIDE - 0.003), 0.33, z])), new MeshBasicMaterial({ color: "#c9a877" })],
    [boxes(DOORS.map((z): Box => [0.013, 0.7, 0.022, -(SIDE - 0.001), 0.76, z + 0.06])), new MeshBasicMaterial({ color: "#d4373b" })],
  ];
  // Half a door, and its window
  const leaf = boxes([[0.014, 0.86, LEAF, 0, 0.68, 0]]);
  const pane = boxes([[0.014, 0.34, 0.15, -0.01, 0.82, 0]]);

  const mask = solid(slab(0.8, 0.98, 0.04, 0.17, 0.014), black);
  mask.rotation.x = Math.PI / 2;
  mask.position.y = 0.78;
  const chin = solid(boxes([[0.62, 0.05, 0.012, 0, 0.56, 0.045]]), stripeColor, false);
  const lights = [-1, 1].map((side) => {
    const light = solid(new CylinderGeometry(0.058, 0.058, 0.03, 24), headlight, false);
    light.rotation.x = Math.PI / 2;
    light.position.set(side * 0.27, 0.43, 0.045);
    return light;
  });
  // Each end says where the train is going when that end leads.
  const fronts = ends.map((name) => {
    const words = painting(512, 96, (c) => {
      c.fillStyle = "#0a0a0a";
      c.fillRect(0, 0, 512, 96);
      lettering(c, name, { size: 62, color: "#ffb52b" });
    });
    const sign = new Mesh(new PlaneGeometry(0.56, 0.105), new MeshBasicMaterial({ map: words }));
    sign.position.set(0, 1.14, 0.047);
    const front = new Group();
    front.add(mask.clone(), sign, chin.clone(), ...lights.map((light) => light.clone()));
    return front;
  });

  /**
   * Puts together a train of three cars, with doors that open on its right.
   * `scale` is its size, and `height` is how far up it rides.
   */
  const build = (track: Track, { scale = 1, height = 0.3 } = {}) => {
    const group = new Group();
    const leaves: InstancedMesh[] = [];
    const insides: Mesh[] = [];
    const cars = [-1, 0, 1].map((place) => {
      const car = new Group();
      for (const part of parts) car.add(solid(...part));
      car.add(solid(stripe, stripeColor, false));
      for (const part of inside) insides.push(solid(...part, false));
      for (const [shape, material] of [[leaf, doorSteel], [pane, glass]] as const) {
        leaves.push(new InstancedMesh(shape, material, DOORS.length * 2));
      }
      car.add(...insides.slice(-inside.length), ...leaves.slice(-2));
      if (place !== 0) {
        const end = fronts[place < 0 ? 0 : 1].clone();
        end.position.z = place * (CAR / 2 + 0.01);
        if (place < 0) end.rotation.y = Math.PI;
        car.add(end);
      }
      if (place < 1) car.add(solid(link, dark));
      car.scale.setScalar(scale);
      group.add(car);
      return car;
    });

    const back = new Vector2();
    const ahead = new Vector2();
    const spot = new Matrix4();
    let opened = -1;
    const train = {
      group,
      /** Puts the middle of the train at this distance along its track. */
      moveTo(along: number) {
        cars.forEach((car, i) => {
          const middle = along + (i - 1) * (CAR + GAP) * scale;
          // A car rides on two sets of wheels, so it turns as they do.
          track.at(middle - 1.4 * scale, back);
          track.at(middle + 1.4 * scale, ahead);
          car.position.set((back.x + ahead.x) / 2, height, (back.y + ahead.y) / 2);
          car.rotation.y = Math.atan2(ahead.x - back.x, ahead.y - back.y);
        });
      },
      /** Slides the doors into the walls, from 0 for shut to 1 for open. */
      openDoors(open: number) {
        if (open === opened) return;
        opened = open;
        for (const mesh of insides) mesh.visible = open > 0.01;
        // Each half gets narrower towards its own side of the doorway, which
        // looks the same as sliding into the wall.
        const left = 1 - open * 0.9;
        const middle = CRACK / 2 + LEAF - (LEAF * left) / 2;
        for (const mesh of leaves) {
          DOORS.forEach((door, i) => {
            spot.makeScale(1, 1, left);
            mesh.setMatrixAt(i * 2, spot.setPosition(-SIDE, 0, door - middle));
            mesh.setMatrixAt(i * 2 + 1, spot.setPosition(-SIDE, 0, door + middle));
          });
          mesh.instanceMatrix.needsUpdate = true;
        }
      },
    };
    train.openDoors(0);
    return train;
  };

  return {
    build,
    /** Turns the lights on inside, from 0 to 1. At night they're already on. */
    light(on: number) {
      glass.emissiveIntensity = Math.max(glass.emissiveIntensity, on * 1.25);
    },
  };
}

/** The body of a car: its outline from the front, pulled to its full length. */
function shell() {
  const w = 0.43;
  const h = 1.12;
  const r = 0.2;
  const outline = new Shape();
  outline.moveTo(-w + 0.04, 0);
  outline.lineTo(w - 0.04, 0);
  outline.quadraticCurveTo(w, 0, w, 0.06);
  outline.lineTo(w, h - r);
  outline.bezierCurveTo(w, h - r * 0.35, w - r * 0.5, h, w - r * 1.25, h);
  outline.lineTo(-w + r * 1.25, h);
  outline.bezierCurveTo(-w + r * 0.5, h, -w, h - r * 0.35, -w, h - r);
  outline.lineTo(-w, 0.06);
  outline.quadraticCurveTo(-w, 0, -w + 0.04, 0);
  const depth = CAR - 0.16;
  return new ExtrudeGeometry(outline, {
    depth,
    bevelSize: 0.035,
    bevelThickness: 0.08,
    bevelSegments: 5,
    curveSegments: 12,
  }).translate(0, 0.16, -depth / 2);
}
