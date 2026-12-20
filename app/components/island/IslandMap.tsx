"use client";
import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import type { IslandArt } from "@/lib/journey/config";
import { doneBreadcrumbs, goalPoint, pointPercent } from "@/lib/journey/placement";
import { IslandMarker } from "./IslandMarker";

export interface IslandMapProps {
    art: IslandArt;
    /** 0-based current point. null = no data yet: the painting shows alone. */
    point: number | null;
    /** Text for screen readers (describePosition). Not used while there is no data. */
    label: string | null;
    /** Seam for slice 5. Undefined = the marker is not a button. */
    onOpenStrip?: () => void;
    /** Used to remount the marker (pop + pulse) when the island or point changes. */
    markerKey: string;
    /** Accessible name for the marker when it is a button. */
    markerLabel?: string;
}

// Dev-only helper (never in production): add ?points to the URL to see all 25 numbered badges and
// the x% / y% of every tap on the painting. This is how the point coordinates were frozen.
const subscribeNothing = () => () => {};
const readPointsFlag = () => window.location.search.includes("points");
function usePointsOverlay(): boolean {
    const on = useSyncExternalStore(subscribeNothing, readPointsFlag, () => false);
    return process.env.NODE_ENV !== "production" && on;
}

/** The painting in its paper frame, with breadcrumbs, the goal ring and the marker on top. */
export function IslandMap({ art, point, label, onOpenStrip, markerKey, markerLabel }: IslandMapProps) {
    const [imageFailed, setImageFailed] = useState(false);
    const [tap, setTap] = useState<string | null>(null);
    const showPoints = usePointsOverlay();

    const showMarks = point !== null && !imageFailed;
    const current = point === null ? null : pointPercent(art, point);
    const goal = point === null ? null : goalPoint(art, point);

    const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - box.left) / box.width) * 100;
        const y = ((e.clientY - box.top) / box.height) * 100;
        const text = `[${x.toFixed(1)}, ${y.toFixed(1)}]`;
        console.log("island tap", text);
        setTap(text);
    };

    return (
        <div
            role={onOpenStrip ? "group" : "img"}
            aria-label={label ?? undefined}
            onClick={showPoints ? onTap : undefined}
            style={{ aspectRatio: `${art.width} / ${art.height}` }}
            className="line relative w-full overflow-hidden rounded-card border-ink bg-sea shadow-lift"
        >
            {!imageFailed && (
                <Image
                    src={art.src}
                    alt=""
                    fill
                    priority
                    sizes="(max-width: 432px) 100vw, 432px"
                    onError={() => setImageFailed(true)}
                    className="object-cover select-none"
                    draggable={false}
                />
            )}

            {showMarks && (
                <>
                    {doneBreadcrumbs(art, point).map((p, i) => (
                        <span
                            key={i}
                            aria-hidden="true"
                            style={{ left: `${p.x}%`, top: `${p.y}%` }}
                            className="pointer-events-none absolute size-(--island-dot) -translate-x-1/2 -translate-y-1/2 rounded-pill border-[1.5px] border-solid border-ink bg-accent"
                        />
                    ))}
                    {goal && (
                        <span
                            aria-hidden="true"
                            style={{ left: `${goal.x}%`, top: `${goal.y}%` }}
                            className="line pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-pill border-ink bg-surface-raised"
                        />
                    )}
                    {current && (
                        <IslandMarker
                            key={markerKey}
                            x={current.x}
                            y={current.y}
                            onOpen={onOpenStrip}
                            label={markerLabel}
                        />
                    )}
                </>
            )}

            {showPoints && (
                <>
                    {art.points.map(([x, y], i) => (
                        <span
                            key={i}
                            style={{ left: `${x}%`, top: `${y}%` }}
                            className="pointer-events-none absolute grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-pill border-[1.5px] border-solid border-ink bg-surface-raised text-caption font-semibold text-ink"
                        >
                            {i + 1}
                        </span>
                    ))}
                    <span className="pointer-events-none absolute top-1 left-1 rounded-sign bg-ink px-1.5 text-caption text-surface">
                        {tap ?? "tap the art"}
                    </span>
                </>
            )}
        </div>
    );
}
