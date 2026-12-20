import { useState, useEffect, useCallback, useRef } from "react";
import type { JourneyPosition } from "@/lib/journey/position";

export type JourneyData = JourneyPosition & { stepsPerPoint: number; pointsPerIsland: number };

/**
 * Where the character stands on the island (GET /api/journey).
 * Keeps the last good answer when a refresh fails, so the screen never goes blank.
 * Refetches when the app comes back to the foreground and when the network returns.
 */
export function useJourney() {
    const [data, setData] = useState<JourneyData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const inFlight = useRef<Promise<boolean> | null>(null);

    /** Fetches again. Calls that overlap share one request. Resolves true on success (pull-to-refresh needs it). */
    const refresh = useCallback((): Promise<boolean> => {
        if (inFlight.current) return inFlight.current;
        const run = (async () => {
            try {
                const response = await fetch("/api/journey");
                if (!response.ok) throw new Error(`journey ${response.status}`);
                setData((await response.json()) as JourneyData);
                setError(false);
                return true;
            } catch (err) {
                console.error("Failed to fetch journey:", err);
                setError(true);
                return false;
            } finally {
                setLoading(false);
                inFlight.current = null;
            }
        })();
        inFlight.current = run;
        return run;
    }, []);

    useEffect(() => {
        void refresh();
        const onVisible = () => {
            if (document.visibilityState === "visible") void refresh();
        };
        const onOnline = () => void refresh();
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("online", onOnline);
        return () => {
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("online", onOnline);
        };
    }, [refresh]);

    return { data, loading, error, refresh };
}
