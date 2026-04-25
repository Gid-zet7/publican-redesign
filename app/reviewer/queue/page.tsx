import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import TrackBadge from "@/app/components/TrackBadge";
import StatusPill from "@/app/components/StatusPill";
import QueueClient from "./QueueClient";

export default async function ReviewerQueuePage() {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "REVIEWER") redirect("/login");

    const declarations = await prisma.declaration.findMany({
        where: { riskTrack: { in: ["AMBER", "RED"] } },
        orderBy: { createdAt: "desc" },
        include: {
            importer: { select: { name: true } },
            appeal: true,
        },
    });

    // Sort by SLA
    const sorted = declarations.sort((a, b) => {
        const aT = a.appeal?.slaDeadline?.getTime() ?? Infinity;
        const bT = b.appeal?.slaDeadline?.getTime() ?? Infinity;
        return aT - bT;
    });

    const serialized = sorted.map((d) => ({
        id: d.id,
        importerName: d.importer.name,
        hsCode: d.hsCode,
        declaredValue: d.declaredValue,
        riskScore: d.riskScore,
        riskTrack: d.riskTrack,
        status: d.status,
        slaDeadline: d.appeal?.slaDeadline?.toISOString() ?? null,
        appealOutcome: d.appeal?.outcome ?? null,
    }));

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Review Queue</h1>
            <p className="text-sm text-gray-500 mb-8">AMBER and RED declarations sorted by SLA urgency</p>
            <QueueClient declarations={serialized} />
        </div>
    );
}
