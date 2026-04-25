import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mockOCR } from "@/lib/mockML";

// POST /api/appeals/[id]/upload — upload documents
export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    // Get existing appeal
    const appeal = await prisma.appeal.findUnique({
        where: { id },
        include: { declaration: true },
    });
    if (!appeal) return NextResponse.json({ error: "Appeal not found" }, { status: 404 });

    // Add file to documents list
    const docs = JSON.parse(appeal.documents);
    docs.push({ name: file.name, size: file.size, uploadedAt: new Date().toISOString() });

    // Mock OCR
    const ocrValue = mockOCR(appeal.declaration.declaredValue);

    const updated = await prisma.appeal.update({
        where: { id },
        data: {
            documents: JSON.stringify(docs),
            ocrExtractedValue: ocrValue,
        },
    });

    // Update declaration status
    await prisma.declaration.update({
        where: { id: appeal.declarationId },
        data: { status: "APPEALED" },
    });

    return NextResponse.json({ ...updated, documents: docs, ocrExtractedValue: ocrValue });
}
