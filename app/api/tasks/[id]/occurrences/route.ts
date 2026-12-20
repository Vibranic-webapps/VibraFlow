import { readSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse, after } from "next/server";
import { reportEvent } from "@/lib/vibradex";
import { completionKey, doneDatesByTask, occurrenceOp } from "@/lib/journey/ledger";

// Island Journey: tick / un-tick ONE occurrence of a recurring task (each tick = one step).
// Body: { date: "YYYY-MM-DD", done: boolean }. `date` is the occurrence's local calendar date.
// Returns the task's full list of done dates so the client can replace its copy.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await readSession();
        if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        const { userId } = session;

        const { id } = await params;
        const task = await prisma.task.findFirst({ where: { id, userId } });
        if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
        if (!task.frequency) {
            return NextResponse.json({ error: "Only recurring tasks have occurrences" }, { status: 400 });
        }

        const body = await request.json().catch(() => null);
        const date = body?.date;
        const done = body?.done;
        if (typeof date !== "string" || typeof done !== "boolean") {
            return NextResponse.json({ error: "Expected { date: 'YYYY-MM-DD', done: boolean }" }, { status: 400 });
        }
        try {
            completionKey(task.id, date); // validates the date shape and that it is a real day
        } catch {
            return NextResponse.json({ error: "date must be a real YYYY-MM-DD date", field: "date" }, { status: 400 });
        }

        await prisma.$transaction([occurrenceOp(prisma, userId, task.id, date, done)]);

        const rows = await prisma.taskCompletion.findMany({
            where: { userId, taskId: task.id },
            select: { taskId: true, key: true },
        });
        const doneDates = doneDatesByTask(rows)[task.id] ?? [];

        after(() => reportEvent(done ? "Occurrence completed" : "Occurrence un-completed", {
            details: { taskId: task.id, date, userId },
        }));

        return NextResponse.json({ taskId: task.id, doneDates });
    } catch (error) {
        console.error("Error updating occurrence:", error);
        return NextResponse.json({ error: "Failed to update occurrence" }, { status: 500 });
    }
}
