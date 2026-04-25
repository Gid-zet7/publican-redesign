import { NextResponse } from "next/server";
import { scoreDeclaration } from "@/lib/mockML";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const hsCode = searchParams.get("hsCode") || "";
    const origin = searchParams.get("origin") || "";
    const declaredValue = Number(searchParams.get("declaredValue")) || 0;

    if (!hsCode || !declaredValue) {
        return NextResponse.json({ error: "Missing params" }, { status: 400 });
    }

    const result = scoreDeclaration(hsCode, declaredValue, origin);
    return NextResponse.json(result);
}
