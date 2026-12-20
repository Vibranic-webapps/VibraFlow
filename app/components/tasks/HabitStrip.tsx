"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Task } from "@/app/types";
import { addDays, startOfDay } from "@/app/lib/calendar";
import { dayKey, habitTileState, isOccurrenceDone, occursOn, weekStart } from "@/app/lib/tasks";
import { habitDayLabel, isDarkColor, weekRangeLabel, type HabitTileState } from "@/lib/habit";
import { OccurrenceError } from "@/app/hooks/useTaskActions";
import { Button } from "@/app/components/ui/Button";
import { AlertIcon, CheckIcon } from "@/app/components/ui/icons";
import { cx } from "@/app/components/ui/cx";

/** How many earlier weeks the "Show earlier weeks" button adds. */
const MORE_WEEKS_STEP = 4;
/** How long a failed-save caption stays if nothing else happens. */
const ERROR_CAPTION_MS = 6000;
/** How long the one-time highlight on the tile a calendar tap pointed at lasts. */
const FLASH_MS = 1200;
const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

interface HabitStripProps {
    task: Task;
    /** week = this week only (list card). grid = next week, this week, then past weeks (detail card). */
    variant: "week" | "grid";
    /** grid only: how many past weeks to show at first (default 5). */
    weeks?: number;
    /** grid only: YYYY-MM-DD to scroll to and highlight once. */
    focusDate?: string;
    /** Injectable for tests and screenshots. Default: now. */
    today?: Date;
    /** Rejects when the save failed; the strip then shows the error caption (the tile is rolled back by the caller). */
    onToggle: (task: Task, date: string, done: boolean) => Promise<void>;
    onMoreWeeks?: () => void;
}

const prefersReducedMotion = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Read a motion token ("220ms", the pop easing) from CSS so animations started from JS use the same values. */
const cssToken = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Run a small Web Animation on an element, honouring reduced motion and the app's motion tokens. */
function playOnce(el: HTMLElement | null, keyframes: Keyframe[], durationToken: string, easingToken?: string) {
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate(keyframes, {
        duration: parseFloat(cssToken(durationToken)) || 160,
        easing: easingToken ? cssToken(easingToken) || "ease-out" : "ease-out",
    });
}

interface TileProps {
    day: Date;
    state: HabitTileState;
    isToday: boolean;
    pending: boolean;
    flash: boolean;
    color: string;
    onTap: (day: Date) => void;
    registerEl: (key: string, el: HTMLElement | null) => void;
}

/** One day. Five looks (see the contract): done, open, future, no occurrence, plus the today ring. */
function HabitTile({ day, state, isToday, pending, flash, color, onTap, registerEl }: TileProps) {
    const squareRef = useRef<HTMLSpanElement>(null);
    const key = dayKey(day);
    const done = state === "done";

    // Pop only when a tile BECOMES done, not on first render of an already-done tile.
    const wasDone = useRef(done);
    useEffect(() => {
        if (done && !wasDone.current) {
            playOnce(squareRef.current, [{ transform: "scale(0.8)" }, { transform: "scale(1)" }], "--t-pop", "--ease-pop");
            playOnce(squareRef.current?.firstElementChild as HTMLElement | null,
                [{ transform: "scale(0.4)" }, { transform: "scale(1)" }], "--t-pop", "--ease-pop");
        }
        wasDone.current = done;
    }, [done]);

    if (state === "none") {
        return (
            <span aria-hidden="true" className="grid h-(--habit-cell) place-items-center">
                <span className="size-1.5 rounded-full bg-surface-edge" />
            </span>
        );
    }

    const label = `${isToday ? "Today, " : ""}${habitDayLabel(day)}`;
    const interactive = state === "done" || state === "open";

    const square = cx(
        "grid size-(--habit-square) place-items-center rounded-input",
        "transition-[background-color,box-shadow] motion-reduce:transition-none",
        state === "done" && "line border-ink shadow-lift-sm duration-(--t-pop)",
        state === "open" && "line border-ink bg-surface-raised duration-(--t-tap)",
        state === "future" && "border-2 border-dashed border-ink-faint bg-surface-sunk",
        isToday && "outline-2 outline-offset-2 outline-accent-deep",
    );

    return (
        <button
            ref={el => registerEl(key, el)}
            type="button"
            {...(interactive
                ? { "aria-pressed": done, "aria-label": `${label}, ${done ? "done" : "not done"}` }
                : { "aria-disabled": true, tabIndex: -1, "aria-label": `${label}, upcoming` })}
            aria-busy={pending || undefined}
            onClick={() => { if (interactive) onTap(day); }}
            className={cx(
                "press focus-ring grid h-(--habit-cell) min-w-0 place-items-center rounded-input",
                "transition-colors duration-(--t-pop) motion-reduce:transition-none",
                flash && "bg-accent-soft",
                !interactive && "cursor-default",
            )}
        >
            <span ref={squareRef} className={square} style={done ? { background: color } : undefined}>
                {done && (
                    <CheckIcon
                        width={18}
                        height={18}
                        strokeWidth={3.4}
                        aria-hidden="true"
                        className={isDarkColor(color) ? "text-surface" : "text-ink"}
                    />
                )}
            </span>
        </button>
    );
}

/**
 * Habit Strip: one paper tile per day for a recurring task. Tap a past or today tile to tick it,
 * tap again to untick. Future days are visible but locked. Spec: 03 Design/(C) 2026-12-20 - Contract - Habit Strip.
 */
export default function HabitStrip({ task, variant, weeks = 5, focusDate, today, onToggle, onMoreWeeks }: HabitStripProps) {
    const now = today ?? new Date();
    const todayStart = startOfDay(now);
    const thisMonday = weekStart(now);
    const color = task.category?.color ?? "var(--accent)";

    // No point showing weeks from before the habit began: they would only be empty rows.
    const weeksSinceStart = task.startDateTime
        ? Math.max(0, Math.round((thisMonday.getTime() - weekStart(new Date(task.startDateTime)).getTime()) / (7 * 86_400_000)))
        : Number.POSITIVE_INFINITY;

    // Past weeks shown in the grid. Starts at `weeks`, widened if the calendar pointed at an older day.
    const [requestedWeeks, setWeeksBack] = useState(() => {
        if (!focusDate) return weeks;
        const [y, m, d] = focusDate.split("-").map(Number);
        const focusMonday = weekStart(new Date(y, m - 1, d));
        const needed = Math.round((thisMonday.getTime() - focusMonday.getTime()) / (7 * 86_400_000));
        return Math.max(weeks, needed);
    });
    const weeksBack = Math.min(requestedWeeks, weeksSinceStart);
    const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
    const [error, setError] = useState<string | null>(null);
    const [announcement, setAnnouncement] = useState("");
    const [flashing, setFlashing] = useState(() => Boolean(focusDate) && !prefersReducedMotion());

    const tileEls = useRef(new Map<string, HTMLElement>());
    const rowEls = useRef(new Map<string, HTMLElement>());
    const errorTimer = useRef<number | undefined>(undefined);
    const registerEl = (key: string, el: HTMLElement | null) => {
        if (el) tileEls.current.set(key, el); else tileEls.current.delete(key);
    };

    // Grid order: next week on top, this week, then past weeks, newest first.
    const mondayMs = thisMonday.getTime();
    const mondays = useMemo(() => {
        const monday = new Date(mondayMs);
        if (variant === "week") return [monday];
        const list = [addDays(monday, 7), monday];
        for (let k = 1; k <= weeksBack; k++) list.push(addDays(monday, -7 * k));
        return list;
    }, [variant, mondayMs, weeksBack]);

    // Scroll the row of the calendar-tapped day into view, and drop the one-time highlight after FLASH_MS.
    useEffect(() => {
        if (variant !== "grid" || !focusDate) return;
        const [y, m, d] = focusDate.split("-").map(Number);
        const row = rowEls.current.get(dayKey(weekStart(new Date(y, m - 1, d))));
        row?.scrollIntoView({ block: "center" });
        const timer = window.setTimeout(() => setFlashing(false), FLASH_MS);
        return () => window.clearTimeout(timer);
    }, [variant, focusDate]);

    useEffect(() => () => window.clearTimeout(errorTimer.current), []);

    const showError = (text: string) => {
        setError(text);
        window.clearTimeout(errorTimer.current);
        errorTimer.current = window.setTimeout(() => setError(null), ERROR_CAPTION_MS);
    };

    const handleTap = async (day: Date) => {
        const key = dayKey(day);
        if (pending.has(key)) return; // one save per tile at a time; other tiles stay free
        const done = !isOccurrenceDone(task, key);
        const label = habitDayLabel(day);
        setPending(prev => new Set(prev).add(key));
        try {
            await onToggle(task, key, done);
            window.clearTimeout(errorTimer.current);
            setError(null);
            setAnnouncement(`${label} marked ${done ? "done" : "not done"}`);
        } catch (err) {
            // The caller already put the tile back; we add the shake and the caption.
            playOnce(tileEls.current.get(key) ?? null, [
                { transform: "translateX(0)" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" },
                { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "translateX(0)" },
            ], "--t-tap");
            const text = err instanceof OccurrenceError && err.offline
                ? "You are offline. Tick again when you are back."
                : `Could not save ${label}. Tap to try again.`;
            showError(text);
            setAnnouncement(text);
        } finally {
            setPending(prev => { const next = new Set(prev); next.delete(key); return next; });
        }
    };

    const todayColumn = (todayStart.getDay() + 6) % 7;
    const header = (
        <div aria-hidden="true" className="grid grid-cols-7">
            {WEEKDAY_LETTERS.map((letter, i) => (
                <span key={i} className={cx("text-center text-caption", i === todayColumn ? "font-bold text-accent-deep" : "text-ink-soft")}>
                    {letter}
                </span>
            ))}
        </div>
    );

    // Anything to tick in what we show? If not, say so instead of leaving a row of dots.
    const anyOccurrence = mondays.some(m => Array.from({ length: 7 }, (_, i) => addDays(m, i)).some(d => occursOn(task, d)));

    // List card caption: "{n} of {m} this week" = ticked / occurrences from Monday up to and including today.
    let tickedThisWeek = 0;
    let dueThisWeek = 0;
    if (variant === "week") {
        for (let i = 0; i < 7; i++) {
            const day = addDays(thisMonday, i);
            if (day > todayStart || !occursOn(task, day)) continue;
            dueThisWeek++;
            if (isOccurrenceDone(task, dayKey(day))) tickedThisWeek++;
        }
    }

    return (
        <div className="flex flex-col gap-1">
            <div role="group" aria-label={`Habit days for ${task.name}`} className="-mx-2 flex flex-col">
                {header}
                {mondays.map(monday => {
                    const mondayKey = dayKey(monday);
                    return (
                        // The ref sits on the wrapper so a focus scroll shows the week caption too.
                        <div key={mondayKey} ref={el => { if (el) rowEls.current.set(mondayKey, el); else rowEls.current.delete(mondayKey); }}>
                            {variant === "grid" && <p className="px-2 pt-1 text-caption text-ink-soft">{weekRangeLabel(monday)}</p>}
                            <div className="grid grid-cols-7">
                                {Array.from({ length: 7 }, (_, i) => {
                                    const day = addDays(monday, i);
                                    const key = dayKey(day);
                                    return (
                                        <HabitTile
                                            key={key}
                                            day={day}
                                            state={habitTileState(task, day, todayStart)}
                                            isToday={key === dayKey(todayStart)}
                                            pending={pending.has(key)}
                                            flash={flashing && key === focusDate}
                                            color={color}
                                            onTap={handleTap}
                                            registerEl={registerEl}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {error && (
                <p role="alert" className="flex items-start gap-1.5 text-caption text-danger">
                    <AlertIcon width={14} height={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                    {error}
                </p>
            )}
            {!anyOccurrence && <p className="text-caption text-ink-soft">Nothing to tick in this period.</p>}
            {variant === "week" && dueThisWeek > 0 && (
                <p className="text-right text-caption text-ink-soft">{tickedThisWeek} of {dueThisWeek} this week</p>
            )}
            {variant === "grid" && weeksBack < weeksSinceStart && (
                <Button size="sm" className="min-h-11 self-start" onClick={() => { setWeeksBack(w => w + MORE_WEEKS_STEP); onMoreWeeks?.(); }}>
                    Show {MORE_WEEKS_STEP} earlier weeks
                </Button>
            )}

            {/* spoken confirmation of the last tick / failure */}
            <p className="sr-only" aria-live="polite">{announcement}</p>
        </div>
    );
}
