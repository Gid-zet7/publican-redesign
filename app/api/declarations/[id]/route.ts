import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/declarations/[id]
export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const declaration = await prisma.declaration.findUnique({
        where: { id },
        include: { appeal: true, importer: { select: { name: true, email: true } } },
    });

    if (!declaration) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
        ...declaration,
        shapExplanation: JSON.parse(declaration.shapExplanation),
        benchmarkSources: JSON.parse(declaration.benchmarkSources),
        appeal: declaration.appeal
            ? { ...declaration.appeal, documents: JSON.parse(declaration.appeal.documents) }
            : null,
    });
}
