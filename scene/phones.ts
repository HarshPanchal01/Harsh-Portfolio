// Two phones that turn to face you and slide apart. The front one matches the
// page's theme, and the one behind shows the app in the other theme.

import { Group } from "three";
import type { Device } from "./desk";
import { clamp, mix, part } from "./math";
import type { Paint } from "./paint";
import { createScreen } from "./screen";
import { slab, solid } from "./shapes";

const WIDTH = 1.5;
const HEIGHT = 2.73;
/** In a tall window: how much of it they fill, how much of that is below their
 *  middle, and how much the top bar covers, in CSS pixels */
const TALL = 0.4;
const BELOW = 0.2;
const BAR = 60;

export function createPhones(paint: Paint): Device {
  const metal = paint.material("#3a3a3d", "#6f7075", { metalness: 0.95, roughness: 0.24, shine: [0.8, 0.84] });
  const black = paint.material("#0c0c0e", "#050506", { roughness: 0.16, clearcoat: 1, shine: [0.05, 0.39] });
  const body = slab(WIDTH, HEIGHT, 0.16, 0.24, 0.035, 20);
  const face = slab(WIDTH - 0.05, HEIGHT - 0.05, 0.02, 0.225, 0.006, 20);

  const build = () => {
    const phone = new Group();
    const shell = solid(body, metal);
    const glass = solid(face, black, false);
    shell.rotation.x = glass.rotation.x = Math.PI / 2;
    glass.position.z = 0.148;
    const screen = createScreen(WIDTH - 0.13, HEIGHT - 0.13, 0.17);
    screen.mesh.position.z = 0.1705;
    phone.add(shell, glass, screen.mesh);
    return { phone, screen };
  };
  const front = build();
  const behind = build();
  const group = new Group();
  group.add(front.phone, behind.phone);

  return {
    group,
    screens: [front.screen, behind.screen],
    pose(turn, { height, tall, clear }) {
      // On a small phone they shrink to fit between the top bar and the words.
      const size = tall ? clamp((clear - BAR / height) / TALL, 0.5, 1) : 1;
      const facing = part(turn, 0, 0.6);
      const apart = part(turn, 0.28, 0.85);
      front.phone.position.set(mix(0, -0.62, apart), 1.62, 0.3);
      front.phone.rotation.set(-0.04, mix(-2.5, 0.3, facing), 0);
      behind.phone.position.set(mix(0, 0.86, apart), 1.62, -0.5);
      behind.phone.rotation.set(-0.04, mix(-2.5, -0.34, facing), 0);
      // Hidden until it starts to slide out from behind the front one.
      behind.phone.visible = apart > 0.02;
      return {
        x: 0,
        y: 1.5,
        z: 0,
        az: mix(0.12, -0.05, turn),
        el: 0.07,
        d: tall ? 16.8 / size : 9.6,
        ox: tall ? 0 : 0.2,
        oy: tall ? Math.min(-0.18, clear - 0.5 - BELOW * size) : 0.02,
      };
    },
  };
}
