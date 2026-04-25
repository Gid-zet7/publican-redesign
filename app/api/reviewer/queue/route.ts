import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/reviewer/queue
export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "REVIEWER") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const declarations = await prisma.declaration.findMany({
        where: { riskTrack: { in: ["AMBER", "RED"] } },
        orderBy: { createdAt: "desc" },
        include: {
            importer: { select: { name: true, email: true } },
            appeal: true,
        },
    });

    // Sort by SLA deadline ascending (most urgent first)
    const withSla = declarations.map((d) => ({
        ...d,
        shapExplanation: JSON.parse(d.shapExplanation),
        benchmarkSources: JSON.parse(d.benchmarkSources),
        appeal: d.appeal ? { ...d.appeal, documents: JSON.parse(d.appeal.documents) } : null,
    }));

    withSla.sort((a, b) => {
        const aDeadline = a.appeal?.slaDeadline ? new Date(a.appeal.slaDeadline).getTime() : Infinity;
        const bDeadline = b.appeal?.slaDeadline ? new Date(b.appeal.slaDeadline).getTime() : Infinity;
        return aDeadline - bDeadline;
    });

    return NextResponse.json(withSla);
}
