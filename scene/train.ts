import {
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Shape,
  Vector2,
  type BufferGeometry,
  type Material,
} from "three";
import type { Paint } from "./paint";
import { boxes, slab, solid, type Box } from "./shapes";
import type { Track } from "./track";

/** One car's length, and the gap between two cars. */
const CAR = 4.6;
const GAP = 0.22;
/** The middle of a car to its side wall */
const SIDE = 0.475;
const DOORS = [-1.45, 0, 1.45];
const WINDOWS = [-2.0, -0.94, -0.5, 0.5, 0.94, 2.0];
const DOOR_HALVES = [-0.135, 0.135];

export type Train = ReturnType<ReturnType<typeof createTrainYard>>;

/**
 * Builds the parts once. The function it returns puts together a train of
 * three cars in a line's colour.
 */
export function createTrainYard(paint: Paint) {
  const steel = paint.material("#f1f2f5", "#c6c9cf", { metalness: 0.72, roughness: 0.35, shine: [0.38, 0.4] });
  const doorSteel = paint.material("#ffffff", "#b9bcc3", { metalness: 0.6, roughness: 0.36, shine: [0.43, 0.39] });
  const black = paint.material("#0c0c0e", "#050506", { roughness: 0.16, clearcoat: 1, shine: [0.4, 0.66] });
  const dark = paint.material("#2a2b2f", "#111113", { roughness: 0.7, shine: [0.6, 0.33] });
  const glass = paint.lamp("#15171b", "#ffe3b0", 1.25, { roughness: 0.08, clearcoat: 1, shine: [1, 0.55] });
  const headlight = paint.lamp("#ffffff", "#fff4dc", 4, { roughness: 0.2, shine: [0.6, 0.33] });
  const sign = paint.lamp("#ffb01f", "#ffb01f", 1.1, { roughness: 0.5, shine: [0.6, 0.33] });

  const bothSides = (make: (side: number) => Box[]) => [-1, 1].flatMap(make);
  const doorHalves = (width: number, height: number, out: number, y: number) =>
    bothSides((side) =>
      DOORS.flatMap((door) =>
        DOOR_HALVES.map((half): Box => [0.014, height, width, side * (SIDE + out), y, door + half]),
      ),
    );

  const parts: [BufferGeometry, Material, boolean][] = [
    [shell(), steel, true],
    // The black band that the windows sit in
    [boxes(bothSides((side) => [[0.012, 0.44, CAR - 0.5, side * (SIDE - 0.008), 0.82, 0]])), black, false],
    // The gaps around the doors, the doors, then all the glass
    [boxes(bothSides((side) => DOORS.map((z): Box => [0.012, 0.9, 0.57, side * (SIDE - 0.006), 0.68, z]))), dark, false],
    [boxes(doorHalves(0.255, 0.86, 0, 0.68)), doorSteel, false],
    [
      boxes([
        ...bothSides((side) =>
          WINDOWS.map((z): Box => [0.014, 0.3, Math.abs(z) > 1.5 ? 0.24 : 0.36, side * (SIDE - 0.002), 0.83, z]),
        ),
        ...doorHalves(0.15, 0.34, 0.01, 0.82),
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

  const front = new Group();
  const mask = solid(slab(0.8, 0.98, 0.04, 0.17, 0.014), black);
  mask.rotation.x = Math.PI / 2;
  mask.position.y = 0.78;
  front.add(mask, solid(boxes([[0.42, 0.075, 0.01, 0, 1.15, 0.045]]), sign, false));
  for (const side of [-1, 1]) {
    const light = solid(new CylinderGeometry(0.058, 0.058, 0.03, 24), headlight, false);
    light.rotation.x = Math.PI / 2;
    light.position.set(side * 0.27, 0.43, 0.045);
    front.add(light);
  }

  return (color: string, track: Track) => {
    const stripeColor = paint.lamp(color, color, 0.35, { roughness: 0.3, clearcoat: 1, shine: [0.3, 0.33] });
    const group = new Group();
    const cars = [-1, 0, 1].map((place) => {
      const car = new Group();
      for (const part of parts) car.add(solid(...part));
      car.add(solid(stripe, stripeColor, false));
      if (place !== 0) {
        const end = front.clone();
        end.position.z = place * (CAR / 2 + 0.01);
        if (place < 0) end.rotation.y = Math.PI;
        car.add(end);
      }
      if (place < 1) car.add(solid(link, dark));
      group.add(car);
      return car;
    });

    const back = new Vector2();
    const ahead = new Vector2();
    return {
      group,
      /** Puts the middle of the train at this distance along its track. */
      moveTo(along: number) {
        cars.forEach((car, i) => {
          const middle = along + (i - 1) * (CAR + GAP);
          // A car rides on two sets of wheels, so it turns as they do.
          track.at(middle - 1.4, back);
          track.at(middle + 1.4, ahead);
          car.position.set((back.x + ahead.x) / 2, 0.3, (back.y + ahead.y) / 2);
          car.rotation.y = Math.atan2(ahead.x - back.x, ahead.y - back.y);
        });
      },
    };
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
