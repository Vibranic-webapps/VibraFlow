// Pure helpers that turn a journey position into places on the painting. No React, no DOM.
import { ISLANDS, type IslandArt } from "./config.ts";

export type XY = { x: number; y: number };

/** Whole number inside 0..max. NaN / non-numbers -> 0, fractions floor. */
function clampIndex(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.floor(value)));
}

/** The painting for an island index. Island 2+ shows island 1 for now; NaN / negative -> island 1. */
export function islandArtFor(islandIndex: number): IslandArt {
  return ISLANDS[clampIndex(islandIndex, ISLANDS.length - 1)];
}

/** Where point `pointIndex` sits on the painting (percent of width / height). Clamped to the trail. */
export function pointPercent(art: IslandArt, pointIndex: number): XY {
  const [x, y] = art.points[clampIndex(pointIndex, art.points.length - 1)];
  return { x, y };
}

/** The points already finished: every point before the current one. 0 at the start, 24 at the last point. */
export function doneBreadcrumbs(art: IslandArt, pointIndex: number): XY[] {
  const current = clampIndex(pointIndex, art.points.length - 1);
  return art.points.slice(0, current).map(([x, y]) => ({ x, y }));
}

/** The castle gate (last point) while you are not on it yet, else null. */
export function goalPoint(art: IslandArt, pointIndex: number): XY | null {
  const last = art.points.length - 1;
  if (clampIndex(pointIndex, last) >= last) return null;
  const [x, y] = art.points[last];
  return { x, y };
}

/** How many of the step-meter chips are filled: the steps taken on this point, clamped to the meter. */
export function meterFill(step: number, stepsPerPoint: number): number {
  const max = Number.isFinite(stepsPerPoint) ? Math.max(0, Math.floor(stepsPerPoint)) : 0;
  return clampIndex(step, max);
}

/** Text for screen readers, e.g. "Island 1, point 7 of 25, 4 of 12 steps". Inputs are 0-based. */
export function describePosition(p: {
  island: number;
  point: number;
  step: number;
  pointsPerIsland: number;
  stepsPerPoint: number;
}): string {
  const island = clampIndex(p.island, Number.MAX_SAFE_INTEGER) + 1;
  const point = clampIndex(p.point, Math.max(0, p.pointsPerIsland - 1)) + 1;
  const step = meterFill(p.step, p.stepsPerPoint);
  return `Island ${island}, point ${point} of ${p.pointsPerIsland}, ${step} of ${p.stepsPerPoint} steps`;
}
