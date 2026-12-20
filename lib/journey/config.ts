// Island Journey rules. One place to change the pacing (principle 2: Control).
// Plan: vault `00 Ideas & Backlog/(C) 2026-12-19 - Island Journey - Plan.md`.

/** Completed tasks needed to finish one point (the zoomed-in strip has this many steps). */
export const STEPS_PER_POINT = 12;

/** Points on one island's trail (the zoomed-out map). */
export const POINTS_PER_ISLAND = 25;

/** Derived: completed tasks needed to finish a whole island. */
export const STEPS_PER_ISLAND = STEPS_PER_POINT * POINTS_PER_ISLAND;
