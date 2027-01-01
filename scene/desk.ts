// The projects: one laptop or pair of phones for each one in content/site.ts.

import type { Group } from "three";
import { projects, type Project } from "@/content/site";
import { createBackdrop } from "./backdrop";
import { createLaptop } from "./laptop";
import type { Paint } from "./paint";
import { createPhones } from "./phones";
import type { View } from "./plan";
import type { LoadPicture, Screen } from "./screen";

/** The shape of the window. */
export type Frame = {
  /** Width divided by height */
  aspect: number;
  /** In CSS pixels */
  height: number;
  /** Narrow like a phone, so the words go below the picture */
  tall: boolean;
  /** When it's tall, how far down the words start, from 0 to 1 */
  clear: number;
};

export type Device = {
  group: Group;
  /** The first shows the page's theme, the second the other one. */
  screens: Screen[];
  /** Arranges it for a turn from 0 to 1, and returns where the camera should be. */
  pose(turn: number, frame: Frame): View;
};

const BUILD: Record<Project["shownOn"], (paint: Paint) => Device> = {
  laptop: createLaptop,
  phones: createPhones,
};

/** `changed` is called when a screenshot arrives and the picture needs drawing again. */
export function createDesk(paint: Paint, load: LoadPicture, changed: () => void) {
  const { scene, night } = createBackdrop(paint, { sun: [3, 12, 8], reach: 9 });
  const devices = projects.map(({ shownOn, pictures }) => {
    const device = BUILD[shownOn](paint);
    scene.add(device.group);
    return { ...device, pictures };
  });

  return {
    scene,
    night,

    /** Puts the screenshots for this theme on every screen. */
    theme(dark: boolean) {
      for (const { screens, pictures } of devices) {
        screens.forEach((screen, i) => {
          const file = dark === (i === 0) ? pictures.dark : pictures.light;
          screen
            .show(file, load)
            .then(changed)
            .catch((error) => console.warn(`The screenshot ${file} didn't load.`, error));
        });
      }
    },

    /** Shows only this project's device. */
    pose(project: number, turn: number, frame: Frame) {
      devices.forEach(({ group }, i) => (group.visible = i === project));
      return devices[project].pose(turn, frame);
    },
  };
}
