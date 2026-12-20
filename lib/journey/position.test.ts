import { test } from "node:test";
import assert from "node:assert/strict";
import { journeyPosition, POINTS_PER_ISLAND, STEPS_PER_ISLAND, STEPS_PER_POINT } from "./position.ts";

test("config: 12 steps x 25 points = 300 steps per island", () => {
  assert.equal(STEPS_PER_POINT, 12);
  assert.equal(POINTS_PER_ISLAND, 25);
  assert.equal(STEPS_PER_ISLAND, 300);
});

test("start: nothing completed since the baseline -> island 0, point 0, step 0", () => {
  assert.deepEqual(journeyPosition(40, 40), { steps: 0, island: 0, point: 0, step: 0 });
});

test("each completed task is +1 step on the same point", () => {
  assert.deepEqual(journeyPosition(5, 0), { steps: 5, island: 0, point: 0, step: 5 });
  assert.deepEqual(journeyPosition(11, 0), { steps: 11, island: 0, point: 0, step: 11 });
});

test("the 12th task moves the marker to the next point and the strip restarts", () => {
  assert.deepEqual(journeyPosition(12, 0), { steps: 12, island: 0, point: 1, step: 0 });
  assert.deepEqual(journeyPosition(13, 0), { steps: 13, island: 0, point: 1, step: 1 });
});

test("last step of the last point is still island 0", () => {
  assert.deepEqual(journeyPosition(299, 0), { steps: 299, island: 0, point: 24, step: 11 });
});

test("300 tasks finish the island -> island 1, point 0, step 0", () => {
  assert.deepEqual(journeyPosition(300, 0), { steps: 300, island: 1, point: 0, step: 0 });
  assert.deepEqual(journeyPosition(625, 0), { steps: 625, island: 2, point: 2, step: 1 });
});

test("baseline: old history is ignored, journey starts at zero", () => {
  assert.deepEqual(journeyPosition(143, 130), { steps: 13, island: 0, point: 1, step: 1 });
});

test("un-completing a task moves you back one step (derived, no drift)", () => {
  assert.equal(journeyPosition(12, 0).point, 1);
  assert.deepEqual(journeyPosition(11, 0), { steps: 11, island: 0, point: 0, step: 11 });
});

test("count below the baseline (tasks deleted) clamps to the start, never negative", () => {
  assert.deepEqual(journeyPosition(3, 10), { steps: 0, island: 0, point: 0, step: 0 });
});

test("garbage input does not crash", () => {
  assert.deepEqual(journeyPosition(NaN, 0), { steps: 0, island: 0, point: 0, step: 0 });
  assert.deepEqual(journeyPosition(7.9, 0), { steps: 7, island: 0, point: 0, step: 7 });
});
