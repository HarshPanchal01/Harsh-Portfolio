// Turns the list of jobs into a map: where each station goes, how the tracks
// bend, where the camera stands, and where every train is at each stop.
// Nothing here draws anything, and nothing is placed by hand, so a new job in
// content/site.ts gets its station, camera and trains from these rules.
//
// Distances are in the scene's own units. A train is about 15 long.
// x runs along the tracks, z goes from the back (-) to the front (+).

import type { Job, Line } from "@/content/site";

/** Where each line runs when all three are side by side. */
const LANE: Record<Line, number> = { software: -1.05, platform: 0, data: 1.05 };
/** Where each line runs after the outer two have swung away. */
const BRANCH: Record<Line, number> = { software: -13, platform: 0, data: 13 };

const LINES = Object.keys(LANE) as Line[];

export type Station = {
  x: number;
  z: number;
  length: number;
  width: number;
  /** The line of the train that pulls in here. */
  lead: Line;
  /** On one line only, so the lines swing apart to give it room. */
  alone: boolean;
};

/** A stretch where the lines swing apart and come back together. */
type Split = { start: number; out: number; back: number; joined: number };

/**
 * What the camera looks at (x, y, z), from which side (az), how far down (el)
 * and how far away (d). ox and oy move the picture off-centre, which leaves
 * clean space for the words.
 */
export type View = {
  x: number;
  y: number;
  z: number;
  az: number;
  el: number;
  d: number;
  ox: number;
  oy: number;
};

/**
 * The part of the window that a screen's words leave for the picture, from 0 at
 * the top to 1. `bottom` only counts when the words are below the picture.
 */
export type Free = { top: number; bottom: number };

/** How much of the window's top is behind the top bar, in CSS pixels */
export const BAR = 60;

export type Plan = {
  stations: Station[];
  /** The corners of each track, as [x, z]. */
  tracks: Record<Line, [number, number][]>;
  /** One view per stop: the opening, all the lines, then each job. */
  wide: View[];
  tall: View[];
  /** How far along x each train is, at each stop. */
  trains: Record<Line, number[]>;
  /** How far back the city stands. */
  cityZ: number;
};

export function planMap(jobs: Pick<Job, "lines">[]): Plan {
  const stations = placeStations(jobs);
  const splits = findSplits(stations);
  const views = placeCamera(stations);
  return {
    stations,
    tracks: bendTracks(stations, splits),
    ...views,
    trains: placeTrains(stations),
    // Normally just behind the tracks. If the lines are already apart at the
    // first station, it moves back so the software line doesn't run through it.
    cityZ: stations[0].alone ? -10 : 0,
  };
}

function placeStations(jobs: Pick<Job, "lines">[]): Station[] {
  const stations: Station[] = [];
  for (const { lines } of jobs) {
    const alone = lines.length === 1;
    const lanes = lines.map((line) => LANE[line]);
    const front = Math.max(...lanes);
    const back = Math.min(...lanes);
    stations.push({
      x: nextX(stations, lines[0], alone),
      z: alone ? BRANCH[lines[0]] : (front + back) / 2,
      length: alone ? 11 : 14,
      width: 1.85 + front - back,
      lead: lines[0],
      alone,
    });
  }
  return stations;
}

function nextX(before: Station[], line: Line, alone: boolean): number {
  const last = before.at(-1);
  if (!last) return 10;
  if (!alone) return last.x + (last.alone ? 37 : 34);
  if (!last.alone) return last.x + 28;
  // The lines are already apart. Neighbours on different lines can sit almost
  // side by side, but two on the same line need room for a train between them.
  let x = last.x + 9;
  for (let i = before.length - 1; i >= 0 && before[i].alone; i--) {
    if (before[i].lead === line) x = Math.max(x, before[i].x + 28);
  }
  return x;
}

function findSplits(stations: Station[]): Split[] {
  const splits: Split[] = [];
  stations.forEach((station, i) => {
    if (!station.alone) return;
    const back = station.x + 10.5;
    if (stations[i - 1]?.alone) {
      Object.assign(splits[splits.length - 1], { back, joined: back + 12 });
    } else {
      const start = station.x - 13.5;
      splits.push({ start, out: start + 12, back, joined: back + 12 });
    }
  });
  return splits;
}

function bendTracks(stations: Station[], splits: Split[]): Plan["tracks"] {
  const end = stations[stations.length - 1].x + 66;
  const track = (line: Line): [number, number][] => {
    const lane = LANE[line];
    const branch = BRANCH[line];
    const corners = splits.flatMap((s): [number, number][] => [
      [s.start, lane],
      [s.out, branch],
      [s.back, branch],
      [s.joined, lane],
    ]);
    // The middle line never swings away, so it has no corners.
    return [[-150, lane], ...(lane === branch ? [] : corners), [end, lane]];
  };
  return {
    software: track("software"),
    platform: track("platform"),
    data: track("data"),
  };
}

function placeCamera(stations: Station[]): { wide: View[]; tall: View[] } {
  const first = stations[0];
  const last = stations[stations.length - 1];
  // The view of the whole map moves back as the map gets longer.
  const zoom = Math.max(1, (last.x - first.x) / 74);

  const opening = { x: -25.4, y: 0.7, z: 0.2, az: 0.98, el: 0.13, d: 23, ox: 0, oy: 0.2 };
  const map = { x: (first.x + last.x) / 2 - 9, y: 0, z: 0, az: -0.22, el: 0.84, d: 124 * zoom, ox: 0, oy: 0.15 };
  const jobs = stations.map((station, i): View => {
    const at = { x: station.x, y: 0.6, z: station.alone ? station.z : 0 };
    // The first is low and further back, to fit the city behind it.
    if (i === 0) return { ...at, y: 1.6, az: 0.66, el: 0.17, d: 40, ox: 0.25, oy: 0.2 };
    if (!station.alone) return { ...at, az: 0.86, el: 0.17, d: 37, ox: 0.23, oy: 0.08 };
    if (station.z === 0) return { ...at, az: 0.86, el: 0.3, d: 35, ox: 0.22, oy: 0.06 };
    return { ...at, az: 0.5, el: 0.42, d: 39, ox: 0.23, oy: 0.03 };
  });

  // On a phone the words go below the train instead of beside it, so the
  // camera moves back and the picture moves up.
  return {
    wide: [opening, map, ...jobs],
    tall: [
      { ...opening, x: -22.5, az: 1.12, el: 0.15, d: 35, oy: 0.14 },
      { ...map, az: 1.2, el: 0.8, d: 190 * zoom, oy: 0.17 },
      ...jobs.map((view, i) => ({
        ...view,
        d: view.d * (i === 0 ? 1.3 : 1.18),
        ox: 0,
        oy: i === 0 ? -0.13 : -0.2,
      })),
    ],
  };
}

/** Where a train waits before its first job: at the opening, then at the map. */
const WAITING: Record<Line, [number, number]> = {
  software: [-142, -76],
  data: [-130, -60],
  platform: [-118, -90],
};
/** How far behind the current station a waiting train stays. */
const BEHIND: Record<Line, number> = { software: 40, data: 60, platform: 80 };

function placeTrains(stations: Station[]): Plan["trains"] {
  const leads = stations.map((station) => station.lead);

  const along = (line: Line): number[] => {
    // The train in the opening picture is the one that reaches the first job.
    const stops = line === leads[0] ? [-24, 2] : [...WAITING[line]];
    stations.forEach((station, i) => {
      const next = leads.indexOf(line, i);
      const finished = next === -1 && leads.includes(line);
      let x: number;
      if (next === i) x = station.x;
      // Nothing left to stop for, so it pulls ahead and out of the picture.
      else if (finished) x = station.x + (station.alone ? 23 : 38);
      // Waiting for a later stop, and never so close that it's already there.
      else {
        x = station.x + (station.alone && stations[i - 1]?.alone ? 9 : -BEHIND[line]);
        if (next > i) x = Math.min(x, stations[next].x - 28);
      }
      // Trains don't go backwards.
      stops.push(Math.max(x, stops[stops.length - 1]));
    });
    return stops;
  };
  return Object.fromEntries(LINES.map((line) => [line, along(line)])) as Plan["trains"];
}
