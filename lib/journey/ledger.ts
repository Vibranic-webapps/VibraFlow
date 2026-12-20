// Island Journey step ledger: one TaskCompletion row = one step walked.
// Plan: vault `00 Ideas & Backlog/(C) 2026-12-19 - Island Journey - Plan.md` (sections 2, 3, 6a).
//
// Pure helpers only (no prisma import), so they stay unit-testable with `node --test`.
// The route passes in the prisma client and runs the returned ops inside its $transaction.
import type { PrismaClient } from "@prisma/client";

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The ledger key that makes a completion count once.
 * - one-off task:          "<taskId>"
 * - recurring occurrence:  "<taskId>:YYYY-MM-DD" (the occurrence's local Europe/Brussels date)
 */
export function completionKey(taskId: string, occurrenceDate?: string): string {
  if (typeof taskId !== "string" || taskId.trim() === "") {
    throw new TypeError("completionKey: taskId is required");
  }
  if (occurrenceDate === undefined) return taskId;

  const m = DATE_ONLY.exec(occurrenceDate);
  if (!m) throw new RangeError(`completionKey: occurrenceDate must be YYYY-MM-DD, got "${occurrenceDate}"`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new RangeError(`completionKey: "${occurrenceDate}" is not a real calendar date`);
  }
  return `${taskId}:${occurrenceDate}`;
}

export type LedgerChange = "add" | "remove" | null;

/**
 * What a task PATCH means for the ledger.
 * Only a ONE-OFF task (no frequency after the patch) whose `completed` really flips writes
 * anything; recurring tasks get their own per-occurrence endpoint in a later slice.
 * Re-sending the stored value (e.g. a form save of an already-done task) is a no-op, so tasks
 * completed before the ledger existed don't hand out free steps when they are edited.
 */
export function ledgerChange(
  stored: { completed: boolean; frequency: string | null },
  patch: { completed?: unknown; frequency?: unknown },
): LedgerChange {
  if (typeof patch.completed !== "boolean") return null;
  const frequencyAfter = patch.frequency === undefined ? stored.frequency : patch.frequency;
  if (frequencyAfter) return null;
  if (patch.completed === stored.completed) return null;
  return patch.completed ? "add" : "remove";
}

/**
 * Group ledger rows of recurring tasks into `{ [taskId]: ["YYYY-MM-DD", ...] }` (sorted).
 * Rows without a task (deleted) or without a date suffix (one-off keys) are skipped.
 */
export function doneDatesByTask(rows: { taskId: string | null; key: string }[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const { taskId, key } of rows) {
    if (!taskId || !key.startsWith(`${taskId}:`)) continue;
    const date = key.slice(taskId.length + 1);
    if (!DATE_ONLY.test(date)) continue;
    (out[taskId] ??= []).push(date);
  }
  for (const id of Object.keys(out)) out[id].sort();
  return out;
}

export type LedgerDb = Pick<PrismaClient, "taskCompletion">;

/**
 * The prisma op for ticking / un-ticking ONE occurrence of a recurring task.
 * Same guarantees as `ledgerOps`: ticking twice counts once, un-ticking is idempotent and owner-scoped.
 */
export function occurrenceOp(db: LedgerDb, userId: string, taskId: string, date: string, done: boolean) {
  const key = completionKey(taskId, date);
  return done
    ? db.taskCompletion.createMany({ data: [{ userId, taskId, key }], skipDuplicates: true })
    : db.taskCompletion.deleteMany({ where: { userId, key } });
}

/**
 * The prisma ops to run in the same $transaction as the task update.
 * - add:    insert, ON CONFLICT DO NOTHING on [userId, key] -> completing twice still counts once,
 *           and two racing double-clicks can't throw a unique-violation.
 * - remove: delete by [userId, key] -> idempotent, and scoped to the owner.
 */
export function ledgerOps(db: LedgerDb, userId: string, taskId: string, change: LedgerChange) {
  if (change === null) return [];
  const key = completionKey(taskId);
  if (change === "add") {
    return [db.taskCompletion.createMany({ data: [{ userId, taskId, key }], skipDuplicates: true })];
  }
  return [db.taskCompletion.deleteMany({ where: { userId, key } })];
}
