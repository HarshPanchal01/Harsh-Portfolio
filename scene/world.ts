// The map: three lines, their stations and trains, and the city.

import { DoubleSide, Fog } from "three";
import { jobs, lines, type Line } from "@/content/site";
import { createBackdrop } from "./backdrop";
import { createCity } from "./city";
import { clamp, mix, softer } from "./math";
import type { Paint } from "./paint";
import { planMap, type View } from "./plan";
import { slab, solid } from "./shapes";
import { layTrack, ribbon } from "./track";
import { createTrainYard } from "./train";

/** How much of a tall window a train needs below its middle */
const BELOW = 0.12;

export function createWorld(paint: Paint) {
  const plan = planMap(jobs);
  const { scene, sun, night } = createBackdrop(paint, { sun: [20, 40, 26], reach: 62 });
  const fog = new Fog("#ffffff", 60, 150);
  paint.tint(fog.color, "#ffffff", "#000000");
  scene.fog = fog;

  const buildTrain = createTrainYard(paint);
  const routes = (Object.keys(lines) as Line[]).map((name) => {
    const { color } = lines[name];
    const track = layTrack(plan.tracks[name]);
    const gloss = paint.lamp(color, color, 0.22, {
      roughness: 0.83,
      clearcoat: 0.08,
      clearcoatRoughness: 0.25,
      side: DoubleSide,
      shine: [0.24, 0.46],
    });
    const train = buildTrain(color, track);
    scene.add(solid(ribbon(track), gloss), train.group);
    return {
      train,
      /** The train in the opening picture, which rolls in as the page opens */
      first: name === plan.stations[0].lead,
      stops: plan.trains[name].map(track.distanceTo),
    };
  });

  const rim = paint.material("#1d1d1f", "#8e8e93", { roughness: 0.35, metalness: 0.4, shine: [0.9, 0.27] });
  const deck = paint.material("#ffffff", "#1c1c1e", { roughness: 0.3, clearcoat: 0.6, shine: [0.12, 0.26] });
  for (const { x, z, length, width } of plan.stations) {
    const platforms = [
      solid(slab(length + 0.3, width + 0.3, 0.2, 9, 0.03, 24), rim),
      solid(slab(length, width, 0.255, 9, 0.02, 24), deck),
    ];
    for (const platform of platforms) platform.position.set(x, 0, z);
    scene.add(...platforms);
  }

  const city = createCity(paint);
  city.position.z = plan.cityZ;
  scene.add(city);

  return {
    scene,
    night,

    /**
     * Arranges everything for a place in the scroll, and returns where the
     * camera should be.
     *
     * stop: 0 is the opening, 1 the whole map, then one for each job.
     *       2.5 is halfway between the first and second jobs.
     * drift: -0.5 to 0.5 while a stop is on screen, for a little movement.
     * rolledIn: 0 to 1 as the first train arrives.
     * clear: how far down the words start at each stop, if the window is tall.
     */
    pose(
      { stop, drift }: { stop: number; drift: number },
      rolledIn: number,
      { tall, clear }: { tall: boolean; clear: number[] },
    ): View {
      // On a small phone the words need more room, so the train moves up.
      const views = tall
        ? plan.tall.map((view, i) => ({ ...view, oy: Math.min(view.oy, clear[i] - 0.5 - BELOW) }))
        : plan.wide;
      const from = clamp(Math.floor(stop), 0, views.length - 2);
      const t = softer(clamp(stop - from));

      const view = { ...views[from] };
      for (const key of Object.keys(view) as (keyof View)[]) {
        view[key] = mix(view[key], views[from + 1][key], t);
      }
      // Rise a little on the way between stations.
      if (from > 0) view.d += Math.sin(Math.PI * t) * 9;
      view.az += drift * 0.16;
      view.d *= 1 - drift * 0.05;

      for (const { train, first, stops } of routes) {
        const away = first ? (1 - rolledIn) ** 3 * 34 : 0;
        train.moveTo(mix(stops[from], stops[from + 1], t) + drift * 1.6 - away);
      }

      // The city rises on the way to the first job.
      const risen = softer(clamp((stop - 1.3) / 0.7));
      city.visible = risen > 0.001;
      city.scale.y = Math.max(0.001, risen);

      // The fog and the sun follow the camera along the tracks.
      fog.near = view.d + 38;
      fog.far = view.d + 130;
      sun.position.x = view.x + 12;
      sun.target.position.x = view.x;
      return view;
    },
  };
}
