import { test } from "node:test";
import assert from "node:assert/strict";
import { dayKey, parseDayKey, habitDayLabel, weekRangeLabel, tileStateFor, recurringBucket, isDarkColor } from "./habit.ts";

test("dayKey uses local calendar parts, not UTC", () => {
    // 00:30 local on 1 Jan: toISOString() would give 31 Dec for anyone east of Greenwich.
    assert.equal(dayKey(new Date(2026, 0, 1, 0, 30)), "2026-01-01");
    assert.equal(dayKey(new Date(2026, 11, 14, 23, 59)), "2026-12-14");
});

test("parseDayKey round-trips with dayKey", () => {
    assert.equal(dayKey(parseDayKey("2026-03-08")), "2026-03-08");
});

test("habitDayLabel reads like 'Mon 14 Dec'", () => {
    assert.equal(habitDayLabel(new Date(2026, 11, 14)), "Mon 14 Dec");
});

test("weekRangeLabel: same month, across months, across year", () => {
    assert.equal(weekRangeLabel(new Date(2026, 11, 14)), "14 – 20 Dec");
    assert.equal(weekRangeLabel(new Date(2026, 10, 30)), "30 Nov – 6 Dec");
    assert.equal(weekRangeLabel(new Date(2026, 11, 28)), "28 Dec – 3 Jan");
});

test("tileStateFor: the five-kind rule", () => {
    const today = "2026-12-16";
    assert.equal(tileStateFor(false, false, "2026-12-15", today), "none");
    assert.equal(tileStateFor(false, true, "2026-12-15", today), "none");
    assert.equal(tileStateFor(true, true, "2026-12-15", today), "done");
    assert.equal(tileStateFor(true, false, "2026-12-15", today), "open");
    assert.equal(tileStateFor(true, false, today, today), "open");
    assert.equal(tileStateFor(true, true, today, today), "done");
    assert.equal(tileStateFor(true, false, "2026-12-17", today), "future");
    // future can never show as done
    assert.equal(tileStateFor(true, true, "2026-12-17", today), "future");
});

test("recurringBucket: today or upcoming, never overdue/completed", () => {
    assert.equal(recurringBucket(true), "today");
    assert.equal(recurringBucket(false), "upcoming");
});

test("isDarkColor flags dark fills only", () => {
    assert.equal(isDarkColor("#1a1a2e"), true);
    assert.equal(isDarkColor("#E9A03B"), false);
    assert.equal(isDarkColor("#fff"), false);
    assert.equal(isDarkColor("var(--accent)"), false);
});
