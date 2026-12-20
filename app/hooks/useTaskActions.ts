"use client";
import { useRef } from "react";
import { Task } from "@/app/types";
import { toast } from "sonner";
import { toWireDateTimes } from "@/lib/datetime";

/** The API answers 400 with { error: "..." }; show that sentence instead of a generic failure. */
async function apiErrorMessage(res: Response, fallback: string): Promise<string> {
    if (res.status !== 400) return fallback;
    try {
        const body = await res.json();
        return typeof body?.error === "string" && body.error ? body.error : fallback;
    } catch {
        return fallback;
    }
}

/** Thrown by toggleOccurrence when a tick could not be saved. `offline` picks the caption in the Habit Strip. */
export class OccurrenceError extends Error {
    constructor(public readonly offline: boolean) {
        super(offline ? "offline" : "save failed");
    }
}

export function useTaskActions(setTasks: React.Dispatch<React.SetStateAction<Task[]>>) {
    const createTask = async (rawPayload: Record<string, unknown>): Promise<Task | null> => {
        try {
            // Local wall-clock form values -> unambiguous ISO instants (see lib/datetime.ts).
            const payload = toWireDateTimes(rawPayload);
            const res = await fetch("/api/tasks", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (res.ok) {
                const newTask: Task = await res.json();
                setTasks(prev => [...prev, newTask]);
                toast.success(`Added “${newTask.name}”`);
                return newTask;
            }
            toast.error(await apiErrorMessage(res, "Failed to add task."));
            return null;
        } catch (error) {
            console.error("Error adding task:", error);
            toast.error("Error adding task");
            return null;
        }
    };

    const updateTask = async (task: Task, rawUpdates: Partial<Task>): Promise<Task | null> => {
        // Local wall-clock form values -> unambiguous ISO instants; unchanged fields keep their stored value.
        const updates = toWireDateTimes(rawUpdates, task);
        // 1. Optimistic apply — flip the UI immediately, before the network call.
        setTasks(prev => prev.map(t => (t.id === task.id ? { ...t, ...updates } : t)));
        try {
            const res = await fetch(`/api/tasks/${task.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });
            if (res.ok) {
                // 2. Reconcile with the server's authoritative copy (invisible swap).
                const updated: Task = await res.json();
                // The PATCH response has no `doneDates` (only the list endpoint adds them): keep ours.
                setTasks(prev => prev.map(t => (t.id === task.id ? { ...updated, doneDates: t.doneDates } : t)));
                return updated;
            }
            // 3a. Server rejected — roll back to the pre-change snapshot.
            setTasks(prev => prev.map(t => (t.id === task.id ? task : t)));
            toast.error(await apiErrorMessage(res, "Failed to update task."));
            return null;
        } catch (error) {
            // 3b. Network error — roll back too.
            console.error("Error updating task:", error);
            setTasks(prev => prev.map(t => (t.id === task.id ? task : t)));
            toast.error("Error updating task");
            return null;
        }
    };

    const deleteTask = async (task: Task): Promise<boolean> => {
        try {
            const res = await fetch(`/api/tasks/${task.id}`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
            });
            if (res.ok) {
                setTasks(prev => prev.filter(t => t.id !== task.id));
                toast.success(`Deleted “${task.name}”`);
                return true;
            }
            toast.error(await apiErrorMessage(res, "Failed to delete task."));
            return false;
        } catch (error) {
            console.error("Error deleting task:", error);
            toast.error("Error deleting task");
            return false;
        }
    };

    // Ticks in flight per task. While one is pending we only reconcile the date we sent, so a slow
    // response cannot un-tick a tile the user tapped a moment later.
    const pendingTicks = useRef(new Map<string, number>());

    /**
     * Tick / untick one day of a recurring task (the Habit Strip).
     * Optimistic: the tile flips at once. On failure the date is put back and this REJECTS with an
     * OccurrenceError, so the strip can shake the tile and show its inline caption (no toast here).
     */
    const toggleOccurrence = async (task: Task, date: string, done: boolean): Promise<void> => {
        const setDate = (on: boolean) => setTasks(prev => prev.map(t => {
            if (t.id !== task.id) return t;
            const next = new Set(t.doneDates ?? []);
            if (on) next.add(date); else next.delete(date);
            return { ...t, doneDates: [...next].sort() };
        }));

        setDate(done);
        pendingTicks.current.set(task.id, (pendingTicks.current.get(task.id) ?? 0) + 1);
        const finish = () => {
            const left = (pendingTicks.current.get(task.id) ?? 1) - 1;
            if (left > 0) pendingTicks.current.set(task.id, left); else pendingTicks.current.delete(task.id);
            return left;
        };

        let res: Response;
        try {
            res = await fetch(`/api/tasks/${task.id}/occurrences`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date, done }),
            });
        } catch {
            finish();
            setDate(!done);
            throw new OccurrenceError(typeof navigator !== "undefined" && !navigator.onLine);
        }

        const left = finish();
        if (!res.ok) {
            setDate(!done);
            throw new OccurrenceError(false);
        }

        // Reconcile with the server's copy. Unreadable body: keep the optimistic state, it was accepted.
        const body: { doneDates?: unknown } | null = await res.json().catch(() => null);
        const serverDates = Array.isArray(body?.doneDates) ? (body.doneDates as string[]) : null;
        if (!serverDates) return;
        if (left === 0) {
            setTasks(prev => prev.map(t => (t.id === task.id ? { ...t, doneDates: serverDates } : t)));
        } else {
            setDate(serverDates.includes(date));
        }
    };

    return { createTask, updateTask, deleteTask, toggleOccurrence };
}
