"use client";
import { useEffect } from "react";
import { islandArtFor, describePosition } from "@/lib/journey/placement";
import { AlertIcon } from "@/app/components/ui/icons";
import type { useJourney } from "@/app/hooks/useJourney";
import { COPY } from "./copy";
import { IslandMap } from "./IslandMap";
import { IslandPlaque } from "./IslandPlaque";

export interface IslandViewProps {
    journey: ReturnType<typeof useJourney>;
    onOpenTasks: () => void;
    /** Slice 5: opens the zoomed-in strip. Undefined = no strip control anywhere. */
    onOpenStrip?: () => void;
}

/** The zoomed-out island: the painting, a marker on your point, and a plaque with the next step. */
export default function IslandView({ journey, onOpenTasks, onOpenStrip }: IslandViewProps) {
    const { data, loading, error, refresh } = journey;

    // Switching tabs remounts this view, so tasks completed elsewhere show up here (the hook de-duplicates).
    useEffect(() => {
        void refresh();
    }, [refresh]);

    const art = islandArtFor(data?.island ?? 0);
    const label = data ? describePosition(data) : null;

    return (
        <div className="flex flex-col gap-3 px-4 pt-2 pb-4">
            <IslandMap
                art={art}
                point={data ? data.point : null}
                label={label}
                onOpenStrip={onOpenStrip}
                markerKey={data ? `${data.island}-${data.point}` : "none"}
                markerLabel={data ? COPY.openStrip(data.point + 1) : undefined}
            />
            {error && data && (
                <p role="status" className="flex items-center gap-1.5 text-caption text-danger">
                    <AlertIcon width={14} height={14} />
                    {COPY.stale}
                </p>
            )}
            <IslandPlaque
                data={data}
                loading={loading}
                failed={error}
                onOpenTasks={onOpenTasks}
                onRetry={() => void refresh()}
                onOpenStrip={onOpenStrip}
            />
        </div>
    );
}
