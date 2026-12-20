"use client";
import { useRef, useState } from "react";
import { useTasks } from "@/app/hooks/useTasks";
import { useCategories } from "@/app/hooks/useCategories";
import { useTodoStates } from "@/app/hooks/useTodoStates";
import ListView from "@/app/components/tasks/ListView";
import CalendarView from "@/app/components/CalendarView";
import TodoView from "@/app/components/TodoView";
import AccountMenu from "@/app/components/auth/AccountMenu";
import { PullToRefresh } from "@/app/components/ui/PullToRefresh";
import { TabBar, type TabItem } from "@/app/components/ui/TabBar";
import { BoardIcon, CalendarIcon, CheckIcon, IslandIcon } from "@/app/components/ui/icons";
import IslandView from "@/app/components/island/IslandView";
import { useJourney } from "@/app/hooks/useJourney";

type View = "island" | "tasks" | "calendar" | "categories" | "todos";

// The tab the app opens on. Flip to "tasks" to open on the planner again.
const DEFAULT_VIEW: View = "island";

// Phase 1 tab labels match today's content. Phase 2 swaps these for Board / Calendar / Backpack.
const PHASE1_TABS: TabItem[] = [
    { id: "island", label: "Island", icon: <IslandIcon /> },
    { id: "tasks", label: "Tasks", icon: <BoardIcon /> },
    { id: "calendar", label: "Calendar", icon: <CalendarIcon /> },
    { id: "todos", label: "Todos", icon: <CheckIcon /> },
];

const VIEW_TITLES: Record<View, string> = {
    island: "Island",
    tasks: "Tasks",
    calendar: "Calendar",
    categories: "Categories",
    todos: "Todos",
};

export default function Page() {
    const { tasks, setTasks, loading: tasksLoading, refresh: refreshTasks } = useTasks();
    const { categories, setCategories, refresh: refreshCategories } = useCategories();
    const { states, setStates, loading: statesLoading, refresh: refreshStates } = useTodoStates();
    const journey = useJourney();
    const [view, setView] = useState<View>(DEFAULT_VIEW);

    // Pull-to-refresh: refetch the data only (never reloads the app). Any failed list = "couldn't refresh".
    const refreshAll = async () => {
        const results = await Promise.all([refreshTasks(), refreshCategories(), refreshStates(), journey.refresh()]);
        if (results.some((ok) => !ok)) throw new Error("refresh failed");
    };

    // Swipe sideways to move between tabs. We ignore swipes that begin inside a
    // horizontally-scrollable region (calendar time grid, todos board) so those
    // keep their own horizontal scroll.
    const SWIPE_TABS = ["island", "tasks", "calendar", "todos"] as const;
    const touchStart = useRef<{ x: number; y: number; skip: boolean } | null>(null);

    const onTouchStart = (e: React.TouchEvent) => {
        const t = e.touches[0];
        const skip = Boolean((e.target as HTMLElement).closest?.("[data-hscroll]"));
        touchStart.current = { x: t.clientX, y: t.clientY, skip };
    };
    const onTouchEnd = (e: React.TouchEvent) => {
        const s = touchStart.current;
        touchStart.current = null;
        if (!s || s.skip) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;
        // Require a clearly horizontal swipe.
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        const cur = SWIPE_TABS.indexOf(view as (typeof SWIPE_TABS)[number]);
        if (cur === -1) return;
        const next = dx < 0 ? cur + 1 : cur - 1; // swipe left → next tab
        if (next < 0 || next >= SWIPE_TABS.length) return;
        setView(SWIPE_TABS[next]);
    };

    return (
        <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className="flex min-h-0 flex-1 flex-col">
            <header className="flex shrink-0 items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2">
                <h1 className="font-title min-w-0 truncate text-heading font-semibold text-ink">{VIEW_TITLES[view]}</h1>
                <AccountMenu />
            </header>
            {/* The ONE scroll area. A view that wants the full height (calendar) fills it with flex-1 + min-h-0. */}
            <PullToRefresh onRefresh={refreshAll}>
                {view === "island" && <IslandView journey={journey} onOpenTasks={() => setView("tasks")} />}
                {view === "tasks" && <ListView tasks={tasks} setTasks={setTasks} categories={categories} setCategories={setCategories} loading={tasksLoading} />}
                {view === "calendar" && <CalendarView tasks={tasks} setTasks={setTasks} categories={categories} setCategories={setCategories} />}
                {view === "todos" && (
                    <div className="w-full">
                        <TodoView tasks={tasks} setTasks={setTasks} states={states} setStates={setStates} loading={statesLoading} />
                    </div>
                )}
            </PullToRefresh>
            <TabBar
                active={view}
                items={PHASE1_TABS}
                onSelect={(id) => setView(id as View)}
                label="Main"
                className="shrink-0"
            />
        </div>
    );
}
