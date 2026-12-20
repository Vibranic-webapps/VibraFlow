import { test } from "node:test";
import assert from "node:assert/strict";
import { completionKey, ledgerChange, ledgerOps, type LedgerDb } from "./ledger.ts";

test("completionKey: one-off task -> the bare task id", () => {
  assert.equal(completionKey("cl123"), "cl123");
});

test("completionKey: recurring occurrence -> <taskId>:YYYY-MM-DD", () => {
  assert.equal(completionKey("cl123", "2026-12-20"), "cl123:2026-12-20");
  assert.equal(completionKey("cl123", "2028-02-29"), "cl123:2028-02-29"); // leap day
});

test("completionKey: rejects a missing task id", () => {
  assert.throws(() => completionKey(""), TypeError);
  assert.throws(() => completionKey("   "), TypeError);
});

test("completionKey: rejects badly formatted or impossible dates", () => {
  for (const bad of ["2026-1-5", "20261220", "2026-12-20T00:00:00Z", "", "2026-02-30", "2027-02-29", "2026-13-01"]) {
    assert.throws(() => completionKey("cl123", bad), RangeError, bad);
  }
});

const oneOffOpen = { completed: false, frequency: null };
const oneOffDone = { completed: true, frequency: null };
const recurring = { completed: false, frequency: "DAILY" };

test("ledgerChange: completing an open one-off task adds a step", () => {
  assert.equal(ledgerChange(oneOffOpen, { completed: true }), "add");
});

test("ledgerChange: un-completing a done one-off task removes the step", () => {
  assert.equal(ledgerChange(oneOffDone, { completed: false }), "remove");
});

test("ledgerChange: re-sending the stored value is a no-op (no free steps on edit)", () => {
  assert.equal(ledgerChange(oneOffDone, { completed: true }), null);
  assert.equal(ledgerChange(oneOffOpen, { completed: false }), null);
});

test("ledgerChange: no `completed` in the patch, or a non-boolean, does nothing", () => {
  assert.equal(ledgerChange(oneOffOpen, {}), null);
  assert.equal(ledgerChange(oneOffOpen, { completed: "true" }), null);
  assert.equal(ledgerChange(oneOffOpen, { completed: null }), null);
});

test("ledgerChange: recurring tasks never write ledger rows (later slice)", () => {
  assert.equal(ledgerChange(recurring, { completed: true }), null);
  // becoming recurring in the same patch counts as recurring
  assert.equal(ledgerChange(oneOffOpen, { completed: true, frequency: "WEEKLY" }), null);
});

test("ledgerChange: a patch that clears frequency makes it a one-off", () => {
  assert.equal(ledgerChange(recurring, { completed: true, frequency: null }), "add");
});

function fakeDb() {
  const calls: Array<[string, unknown]> = [];
  const db = {
    taskCompletion: {
      createMany: (args: unknown) => (calls.push(["createMany", args]), "op"),
      deleteMany: (args: unknown) => (calls.push(["deleteMany", args]), "op"),
    },
  } as unknown as LedgerDb;
  return { db, calls };
}

test("ledgerOps: add -> one idempotent insert scoped to the user", () => {
  const { db, calls } = fakeDb();
  assert.equal(ledgerOps(db, "u1", "t1", "add").length, 1);
  assert.deepEqual(calls, [["createMany", { data: [{ userId: "u1", taskId: "t1", key: "t1" }], skipDuplicates: true }]]);
});

test("ledgerOps: remove -> delete by owner + key", () => {
  const { db, calls } = fakeDb();
  assert.equal(ledgerOps(db, "u1", "t1", "remove").length, 1);
  assert.deepEqual(calls, [["deleteMany", { where: { userId: "u1", key: "t1" } }]]);
});

test("ledgerOps: no change -> no ops", () => {
  const { db, calls } = fakeDb();
  assert.deepEqual(ledgerOps(db, "u1", "t1", null), []);
  assert.deepEqual(calls, []);
});
