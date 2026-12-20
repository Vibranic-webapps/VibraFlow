// Pure helpers for the Habit Strip (recurring tasks). No React, no "@/" imports, so `npm test` can run them.
// The task-aware wrappers (isOccurrenceDone, habitTileState) live in app/lib/tasks.ts.

export type HabitTileState = "done" | "open" | "future" | "none";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Local calendar day as YYYY-MM-DD, built from year/month/day parts.
 * Never toISOString(): that converts to UTC and shifts the day for anyone east or west of Greenwich.
 */
export function dayKey(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parse a YYYY-MM-DD key back into a local midnight Date. */
export function parseDayKey(key: string): Date {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
}

/** "Mon 14 Dec", used in aria-labels and error captions. */
export function habitDayLabel(date: Date): string {
    return `${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`;
}

/** Caption above a grid week: "14 – 20 Dec" or "30 Nov – 6 Dec" (Monday to Sunday). */
export function weekRangeLabel(monday: Date): string {
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    const end = `${sunday.getDate()} ${MONTH_SHORT[sunday.getMonth()]}`;
    const sameMonth = monday.getMonth() === sunday.getMonth();
    const start = sameMonth ? `${monday.getDate()}` : `${monday.getDate()} ${MONTH_SHORT[monday.getMonth()]}`;
    return `${start} – ${end}`;
}

/**
 * Which of the four tile kinds a day is. Future days can never be ticked (locked product rule),
 * so a future occurrence is "future" even if its key somehow sits in doneDates.
 * Comparing keys (not Date objects) keeps this immune to time-of-day.
 */
export function tileStateFor(occurs: boolean, done: boolean, dayKeyValue: string, todayKeyValue: string): HabitTileState {
    if (!occurs) return "none";
    if (dayKeyValue > todayKeyValue) return "future";
    return done ? "done" : "open";
}

/**
 * Bucket of a recurring task in the list grouping: "today" when it occurs today, otherwise "upcoming".
 * Never "overdue" (a missed day is just an empty tile) and never "completed" (the legacy flag is ignored).
 */
export function recurringBucket(occursToday: boolean): "today" | "upcoming" {
    return occursToday ? "today" : "upcoming";
}

/** True when a hex colour (#RGB or #RRGGBB) is dark enough that an ink-coloured tick would be hard to see. */
export function isDarkColor(color: string, threshold = 0.18): boolean {
    const hex = color.trim().replace(/^#/, "");
    if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return false; // var(--x) etc.: assume light
    const full = hex.length === 3 ? hex.split("").map(c => c + c).join("") : hex;
    const channel = (i: number) => {
        const v = parseInt(full.slice(i, i + 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
    return luminance < threshold;
}
