import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PATCH /api/declarations/[id]/review — reviewer decision
export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "REVIEWER") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { outcome, wtoMethod, reviewerNote } = body;

    // Update declaration status
    const newStatus = outcome === "UPHELD" ? "APPROVED" : outcome === "REJECTED" ? "SEIZED" : "UNDER_REVIEW";

    const declaration = await prisma.declaration.update({
        where: { id },
        data: { status: newStatus, resolvedAt: new Date() },
    });

    // Update appeal
    await prisma.appeal.update({
        where: { declarationId: id },
        data: {
            outcome,
            wtoMethod,
            reviewerNote,
            reviewerId: (session.user as any).id,
        },
    });

    return NextResponse.json(declaration);
}
