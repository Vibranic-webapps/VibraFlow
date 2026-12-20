import { POINTS_PER_ISLAND, STEPS_PER_ISLAND, STEPS_PER_POINT } from "./config.ts";

export type JourneyPosition = {
  /** Completed tasks since the journey started (never negative). */
  steps: number;
  /** 0-based island index. */
  island: number;
  /** 0-based point on the current island's trail. */
  point: number;
  /** Steps finished on the current point, 0 .. STEPS_PER_POINT - 1. */
  step: number;
};

/**
 * Where the character stands. Derived from the live count of completed tasks, never stored,
 * so completing, un-completing or deleting a task can't leave it out of sync.
 *
 * `baseline` = completed tasks when the journey started (the journey begins at step 0).
 */
export function journeyPosition(completedCount: number, baseline: number): JourneyPosition {
  const safeCount = Number.isFinite(completedCount) ? Math.floor(completedCount) : 0;
  const safeBase = Number.isFinite(baseline) ? Math.floor(baseline) : 0;
  const steps = Math.max(0, safeCount - safeBase);
  const intoIsland = steps % STEPS_PER_ISLAND;
  return {
    steps,
    island: Math.floor(steps / STEPS_PER_ISLAND),
    point: Math.floor(intoIsland / STEPS_PER_POINT),
    step: intoIsland % STEPS_PER_POINT,
  };
}

export { POINTS_PER_ISLAND, STEPS_PER_ISLAND, STEPS_PER_POINT };
