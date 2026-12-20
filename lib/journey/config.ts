// Island Journey rules. One place to change the pacing (principle 2: Control).
// Plan: vault `00 Ideas & Backlog/(C) 2026-12-19 - Island Journey - Plan.md`.

/** Completed tasks needed to finish one point (the zoomed-in strip has this many steps). */
export const STEPS_PER_POINT = 12;

/** Points on one island's trail (the zoomed-out map). */
export const POINTS_PER_ISLAND = 25;

/** Derived: completed tasks needed to finish a whole island. */
export const STEPS_PER_ISLAND = STEPS_PER_POINT * POINTS_PER_ISLAND;

/** A spot on a painting, in percent of its width and height: [x, y]. */
export type Pct = readonly [x: number, y: number];

export interface IslandArt {
  id: string;
  /** Public path of the clean overview painting. */
  src: string;
  /** Natural size of the file. Only the RATIO is used (aspect-ratio); the points are in percent. */
  width: number;
  height: number;
  /** Exactly POINTS_PER_ISLAND entries. Index 0 = dock / ship, last = castle gate. */
  points: readonly Pct[];
  /** The non-walkable crystal nook. NOT rendered yet (wish items come in a later slice). */
  crystalNook?: Pct;
}

/** One entry per island painting. Island 2+ reuses island 1 until its art exists (see placement.ts). */
export const ISLANDS: readonly IslandArt[] = [
  {
    id: "island-1",
    src: "/journey/island-1-overview.jpg",
    width: 1200,
    height: 1600,
    // Frozen after checking every point on the real render with the dev-only ?points overlay.
    points: [
      [74.1, 90.9], [67.3, 88.6], [60.6, 86.4], [53.3, 85.0], [46.3, 83.6],
      [39.8, 80.9], [33.9, 77.8], [29.4, 73.8], [32.5, 71.0], [39.6, 67.4],
      [46.4, 67.7], [53.0, 65.2], [59.4, 62.5], [66.0, 60.2], [60.6, 56.8],
      [55.3, 53.1], [53.0, 47.9], [52.6, 42.6], [57.0, 38.3], [54.4, 34.2],
      [47.3, 32.5], [40.2, 31.1], [33.9, 28.1], [38.1, 24.0], [43.4, 20.3],
    ],
    crystalNook: [79, 54],
  },
];
