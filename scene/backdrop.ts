// What the map and the devices both stand on: plain white or black, with a
// sun, a sky and a floor that shows shadows.

import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
} from "three";
import { mix } from "./math";
import type { Paint } from "./paint";

/** `reach` is how far from the middle things can still cast a shadow. */
export function createBackdrop(
  paint: Paint,
  { sun: [x, y, z], reach }: { sun: [x: number, y: number, z: number]; reach: number },
) {
  const scene = new Scene();
  scene.background = paint.tint(new Color(), "#ffffff", "#000000");

  const sun = new DirectionalLight("#ffffff");
  sun.position.set(x, y, z);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 140 });
  const sky = new HemisphereLight("#ffffff", "#d9d9dc");

  // The floor is invisible except for shadows, so the page shows through.
  const shade = new ShadowMaterial();
  const floor = new Mesh(new PlaneGeometry(800, 400), shade);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(sun, sun.target, sky, floor);

  return {
    scene,
    sun,
    /** 0 is day, 1 is night. */
    night(night: number) {
      sun.intensity = mix(1.9, 0.9, night);
      sky.intensity = mix(1.35, 0.12, night);
      // Black ground can't show a shadow.
      shade.opacity = mix(0.17, 0, night);
    },
  };
}
