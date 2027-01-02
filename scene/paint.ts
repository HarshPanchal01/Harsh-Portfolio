// Every material, and how each one changes between day and night.
// Switching theme slides one number from 0 (day) to 1 (night), and everything
// registered here follows it.

import {
  Color,
  MeshPhysicalMaterial,
  type MeshPhysicalMaterialParameters,
  type Texture,
} from "three";
import { mix } from "./math";

type Look = Omit<MeshPhysicalMaterialParameters, "color" | "envMap"> & {
  /** How strongly it reflects the studio, by day and by night. */
  shine: [day: number, night: number];
};

export type Paint = ReturnType<typeof createPaint>;

export function createPaint(studio: Texture) {
  const colors: { color: Color; day: Color; night: Color }[] = [];
  const shiny: { material: MeshPhysicalMaterial; shine: Look["shine"] }[] = [];
  const lamps: { material: MeshPhysicalMaterial; strength: number }[] = [];

  /** Makes a colour that changes with the theme. */
  const tint = (color: Color, day: string, night: string) => {
    colors.push({ color, day: new Color(day), night: new Color(night) });
    return color;
  };

  const material = (day: string, night: string, { shine, ...look }: Look) => {
    const made = new MeshPhysicalMaterial({
      roughness: 0.6,
      envMap: studio,
      ...look,
    });
    tint(made.color, day, night);
    shiny.push({ material: made, shine });
    return made;
  };

  /** A material that also gives off light at night. */
  const lamp = (day: string, glow: string, strength: number, look: Look, night = day) => {
    const made = material(day, night, look);
    made.emissive.set(glow);
    lamps.push({ material: made, strength });
    return made;
  };

  return {
    tint,
    material,
    lamp,
    apply(night: number) {
      for (const c of colors) c.color.copy(c.day).lerp(c.night, night);
      for (const s of shiny) s.material.envMapIntensity = mix(...s.shine, night);
      for (const l of lamps) l.material.emissiveIntensity = l.strength * night;
    },
    /** The reflections have to be made again if the graphics chip resets. */
    setStudio(studio: Texture) {
      for (const s of shiny) s.material.envMap = studio;
    },
  };
}
