import { useId } from "react";
import { Button } from "@/app/components/ui/Button";
import { Card } from "@/app/components/ui/Card";
import { cx } from "@/app/components/ui/cx";
import { AlertIcon } from "@/app/components/ui/icons";
import { meterFill } from "@/lib/journey/placement";
import type { JourneyData } from "@/app/hooks/useJourney";
import { COPY } from "./copy";

export interface IslandPlaqueProps {
    /** Last good answer, or null before the first one / after a failure with nothing cached. */
    data: JourneyData | null;
    /** Waiting for the first answer: show the skeleton. */
    loading: boolean;
    /** The last attempt failed and there is no data to show. */
    failed: boolean;
    onOpenTasks: () => void;
    onRetry: () => void;
    /** Slice 5 seam: when given, a "Walk the path" button appears. */
    onOpenStrip?: () => void;
}

/** One chip of the step meter. Same look as the PullToRefresh chips. */
function Chips({ filled, total }: { filled: number; total: number }) {
    return (
        <div aria-hidden="true" className="mt-2 flex gap-1">
            {Array.from({ length: total }, (_, i) => (
                <span
                    key={i}
                    className={cx(
                        "block h-3 min-w-0 flex-1 rounded-sign border-[1.5px] border-solid transition-colors duration-(--t-tap)",
                        i < filled ? "border-ink bg-accent" : "border-surface-edge bg-surface-sunk",
                    )}
                />
            ))}
        </div>
    );
}

/** Static placeholder block (no pulse, like the habit strip skeleton). */
const Block = ({ className }: { className: string }) => (
    <span aria-hidden="true" className={cx("block rounded-sign bg-surface-sunk", className)} />
);

/** The paper plaque under the painting: where you are, the step meter, and the one button. */
export function IslandPlaque({ data, loading, failed, onOpenTasks, onRetry, onOpenStrip }: IslandPlaqueProps) {
    const titleId = useId();
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;

    if (loading && !data) {
        return (
            <Card as="section" flush aria-busy="true" aria-label={COPY.title} className="p-3">
                <p role="status" className="sr-only">{COPY.loading}</p>
                <div className="flex items-baseline justify-between">
                    <Block className="h-6 w-24" />
                    <Block className="h-5 w-20" />
                </div>
                <Chips filled={0} total={12} />
                <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
                    <Block className="h-3.5 w-30" />
                </div>
            </Card>
        );
    }

    if (!data) {
        // Failed with nothing cached. (`failed` is false only in the instant between mount and the first fetch.)
        return (
            <Card as="section" flush aria-labelledby={titleId} className="p-3">
                <h2 id={titleId} className="font-title text-title font-semibold text-ink">{COPY.title}</h2>
                <div className="mt-2 flex items-center justify-between gap-3">
                    <p role="status" className={cx("flex min-w-0 items-start gap-2 text-body", failed ? "text-danger" : "text-ink-soft")}>
                        <AlertIcon width={18} height={18} className="mt-1" />
                        <span>{offline ? COPY.offline : COPY.error}</span>
                    </p>
                    <Button size="sm" className="shrink-0" onClick={onRetry}>{COPY.retry}</Button>
                </div>
            </Card>
        );
    }

    const { island, point, step, steps, stepsPerPoint, pointsPerIsland } = data;
    const caption =
        steps === 0
            ? COPY.firstRun
            : `${COPY.steps(meterFill(step, stepsPerPoint), stepsPerPoint)} · ${COPY.total(steps)}`;

    return (
        <Card as="section" flush aria-labelledby={titleId} className="p-3">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id={titleId} className="font-title text-title font-semibold text-ink">{COPY.island(island + 1)}</h2>
                <p className="shrink-0 text-body font-semibold text-ink-soft">{COPY.point(point + 1, pointsPerIsland)}</p>
            </div>
            <Chips filled={meterFill(step, stepsPerPoint)} total={stepsPerPoint} />
            <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
                <p className="min-w-0 text-caption text-ink-soft">{caption}</p>
                <div className="flex shrink-0 gap-2">
                    {onOpenStrip && <Button size="sm" onClick={onOpenStrip}>{COPY.walkPath}</Button>}
                    <Button size="sm" variant={steps === 0 ? "primary" : "secondary"} onClick={onOpenTasks}>
                        {COPY.openTasks}
                    </Button>
                </div>
            </div>
        </Card>
    );
}
