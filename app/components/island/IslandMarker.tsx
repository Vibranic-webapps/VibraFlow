import { cx } from "@/app/components/ui/cx";

export interface IslandMarkerProps {
    /** Position on the painting, in percent. */
    x: number;
    y: number;
    /** Slice 5 seam: when given, the marker becomes a 44px button. */
    onOpen?: () => void;
    /** Accessible name, only used when it is a button. */
    label?: string;
}

/**
 * The "you are here" dot: orange body, ink ring (contrasts with light ground), cream halo
 * (contrasts with dark ground), ink centre. The parent gives it a `key` of island-point so it
 * pops and pulses again when the point changes. It teleports; there is no walking animation yet.
 */
export function IslandMarker({ x, y, onOpen, label }: IslandMarkerProps) {
    const dot = (
        <span className="relative block size-(--island-marker)">
            <span
                aria-hidden="true"
                className="island-marker-pulse line absolute inset-0 rounded-pill border-surface-raised"
            />
            <span
                aria-hidden="true"
                className="island-marker-pop line relative block size-full rounded-pill border-ink bg-accent shadow-lift-sm outline-solid outline-(length:--line) outline-surface-raised"
            >
                <span className="absolute top-1/2 left-1/2 size-[33%] -translate-x-1/2 -translate-y-1/2 rounded-pill bg-ink" />
            </span>
        </span>
    );

    const position = { left: `${x}%`, top: `${y}%` };
    const base = "absolute -translate-x-1/2 -translate-y-1/2";

    if (onOpen) {
        return (
            <button
                type="button"
                onClick={onOpen}
                aria-label={label}
                style={position}
                className={cx(base, "focus-ring grid size-(--tap) place-items-center rounded-pill")}
            >
                {dot}
            </button>
        );
    }
    return (
        <div aria-hidden="true" style={position} className={cx(base, "pointer-events-none")}>
            {dot}
        </div>
    );
}
