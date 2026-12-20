import { readSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { journeyPosition, POINTS_PER_ISLAND, STEPS_PER_POINT } from "@/lib/journey/position";

// Where the character stands on the Island Journey. Derived from the step ledger, never stored.
// The ledger starts empty, so the baseline is 0 (old completions don't count).
export async function GET() {
    try {
        const session = await readSession();
        if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        const { userId } = session;

        const count = await prisma.taskCompletion.count({ where: { userId } });
        return NextResponse.json({
            ...journeyPosition(count, 0),
            stepsPerPoint: STEPS_PER_POINT,
            pointsPerIsland: POINTS_PER_ISLAND,
        });
    } catch (error) {
        console.error("Error fetching journey:", error);
        return NextResponse.json({ error: "Failed to fetch journey" }, { status: 500 });
    }
}
