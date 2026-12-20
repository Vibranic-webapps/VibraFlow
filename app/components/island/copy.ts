// Every word on the Island screen, in one place (this app has no i18n layer yet).
export const COPY = {
    title: "Island",
    island: (n: number) => `Island ${n}`,
    point: (n: number, total: number) => `Point ${n} of ${total}`,
    steps: (s: number, t: number) => `${s} of ${t} steps`,
    total: (n: number) => `${n.toLocaleString("en-GB")} in all`,
    firstRun: "Complete a task to take your first step.",
    openTasks: "Open tasks",
    walkPath: "Walk the path",
    openStrip: (point: number) => `Open the zoomed-in view, you are on point ${point}`,
    loading: "Loading your place on the island",
    error: "Couldn't load your place on the island.",
    offline: "You're offline. Your place shows when you're back.",
    retry: "Try again",
    stale: "Couldn't update your place. Pull down to try again.",
};
