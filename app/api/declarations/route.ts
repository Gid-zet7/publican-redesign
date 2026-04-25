import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { scoreDeclaration } from "@/lib/mockML";
import { mockEnrich } from "@/lib/mockML";

// POST /api/declarations — create declaration
export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { hsCode, originCountry, declaredValue, quantity, supplierName } = body;

    // Score
    const { riskScore, riskTrack, shapExplanation } = scoreDeclaration(hsCode, declaredValue, originCountry);
    // Enrich
    const enrichment = mockEnrich(hsCode, originCountry, declaredValue);

    const declaration = await prisma.declaration.create({
        data: {
            importerId: session.user.id,
            hsCode,
            originCountry,
            declaredValue: Number(declaredValue),
            quantity: Number(quantity) || 1,
            supplierName: supplierName || "",
            riskScore,
            riskTrack,
            status: riskTrack === "GREEN" ? "APPROVED" : "UNDER_REVIEW",
            shapExplanation: JSON.stringify(shapExplanation),
            benchmarkSources: JSON.stringify(enrichment.sources),
        },
    });

    // Auto-create appeal stub for AMBER/RED
    if (riskTrack !== "GREEN") {
        const slaHours = riskTrack === "RED" ? 24 : 72;
        await prisma.appeal.create({
            data: {
                declarationId: declaration.id,
                slaDeadline: new Date(Date.now() + slaHours * 60 * 60 * 1000),
            },
        });
    }

    return NextResponse.json(declaration, { status: 201 });
}

// GET /api/declarations — list user's declarations
export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const declarations = await prisma.declaration.findMany({
        where: { importerId: session.user.id },
        orderBy: { createdAt: "desc" },
        include: { appeal: true },
    });

    return NextResponse.json(declarations);
}
