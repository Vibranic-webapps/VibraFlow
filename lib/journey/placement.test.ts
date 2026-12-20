import { test } from "node:test";
import assert from "node:assert/strict";
import { ISLANDS, POINTS_PER_ISLAND } from "./config.ts";
import { doneBreadcrumbs, describePosition, goalPoint, islandArtFor, meterFill, pointPercent } from "./placement.ts";

const art = ISLANDS[0];
const LAST = POINTS_PER_ISLAND - 1;

test("every island has exactly POINTS_PER_ISLAND points", () => {
  for (const island of ISLANDS) assert.equal(island.points.length, POINTS_PER_ISLAND);
});

test("every coordinate is inside 0..100 and no two points are identical", () => {
  for (const island of ISLANDS) {
    const seen = new Set<string>();
    for (const [x, y] of island.points) {
      assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100);
      seen.add(`${x},${y}`);
    }
    assert.equal(seen.size, island.points.length);
  }
});

test("pointPercent: first point is the dock, last is the castle", () => {
  assert.deepEqual(pointPercent(art, 0), { x: art.points[0][0], y: art.points[0][1] });
  assert.deepEqual(pointPercent(art, LAST), { x: art.points[LAST][0], y: art.points[LAST][1] });
});

test("pointPercent clamps and floors", () => {
  assert.deepEqual(pointPercent(art, -1), pointPercent(art, 0));
  assert.deepEqual(pointPercent(art, 25), pointPercent(art, LAST));
  assert.deepEqual(pointPercent(art, 999), pointPercent(art, LAST));
  assert.deepEqual(pointPercent(art, NaN), pointPercent(art, 0));
  assert.deepEqual(pointPercent(art, 1.7), pointPercent(art, 1));
});

test("islandArtFor: island 3 shows island 1; NaN and negative too", () => {
  assert.equal(islandArtFor(2), ISLANDS[0]);
  assert.equal(islandArtFor(0), ISLANDS[0]);
  assert.equal(islandArtFor(-4), ISLANDS[0]);
  assert.equal(islandArtFor(NaN), ISLANDS[0]);
});

test("doneBreadcrumbs: count equals the current point", () => {
  assert.equal(doneBreadcrumbs(art, 0).length, 0);
  assert.equal(doneBreadcrumbs(art, 7).length, 7);
  assert.equal(doneBreadcrumbs(art, LAST).length, LAST);
  assert.equal(doneBreadcrumbs(art, 999).length, LAST);
  assert.equal(doneBreadcrumbs(art, NaN).length, 0);
  assert.deepEqual(doneBreadcrumbs(art, 2)[1], { x: art.points[1][0], y: art.points[1][1] });
});

test("goalPoint: the castle until you reach it, then null", () => {
  assert.deepEqual(goalPoint(art, 0), { x: art.points[LAST][0], y: art.points[LAST][1] });
  assert.deepEqual(goalPoint(art, LAST - 1), { x: art.points[LAST][0], y: art.points[LAST][1] });
  assert.equal(goalPoint(art, LAST), null);
  assert.equal(goalPoint(art, 999), null);
});

test("meterFill clamps to 0..stepsPerPoint", () => {
  assert.equal(meterFill(0, 12), 0);
  assert.equal(meterFill(4, 12), 4);
  assert.equal(meterFill(11, 12), 11);
  assert.equal(meterFill(99, 12), 12);
  assert.equal(meterFill(-3, 12), 0);
  assert.equal(meterFill(NaN, 12), 0);
});

test("describePosition", () => {
  const base = { pointsPerIsland: 25, stepsPerPoint: 12 };
  assert.equal(describePosition({ ...base, island: 0, point: 0, step: 0 }), "Island 1, point 1 of 25, 0 of 12 steps");
  assert.equal(describePosition({ ...base, island: 0, point: 24, step: 11 }), "Island 1, point 25 of 25, 11 of 12 steps");
  assert.equal(describePosition({ ...base, island: 0, point: 6, step: 4 }), "Island 1, point 7 of 25, 4 of 12 steps");
});
