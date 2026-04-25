import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import TrackBadge from "@/app/components/TrackBadge";
import StatusPill from "@/app/components/StatusPill";
import AppealClient from "./AppealClient";

export default async function AppealPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const appeal = await prisma.appeal.findUnique({
        where: { id },
        include: { declaration: true },
    });
    if (!appeal) notFound();

    const docs = JSON.parse(appeal.documents);

    return (
        <div className="max-w-3xl mx-auto px-4 py-8">
            <Link href={`/declarations/${appeal.declarationId}`} className="text-sm text-blue-600 hover:underline mb-4 inline-block">
                ← Back to Declaration
            </Link>

            <h1 className="text-2xl font-bold text-gray-900 mb-1">Appeal Submission</h1>
            <div className="flex items-center gap-2 mb-8">
                <TrackBadge track={appeal.declaration.riskTrack} />
                <StatusPill status={appeal.declaration.status} />
                <span className="text-sm text-gray-500">
                    HS {appeal.declaration.hsCode} · ${appeal.declaration.declaredValue.toLocaleString()}
                </span>
            </div>

            {/* Outcome (if resolved) */}
            {appeal.outcome !== "PENDING" && (
                <div className={`rounded-xl p-5 mb-6 border ${appeal.outcome === "UPHELD"
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-red-50 border-red-200"
                    }`}>
                    <h3 className={`font-semibold ${appeal.outcome === "UPHELD" ? "text-emerald-900" : "text-red-900"}`}>
                        Appeal {appeal.outcome === "UPHELD" ? "Upheld ✓" : "Rejected ✗"}
                    </h3>
                    {appeal.wtoMethod && (
                        <p className="text-sm text-gray-600 mt-1">WTO Method: {appeal.wtoMethod}</p>
                    )}
                    {appeal.reviewerNote && (
                        <p className="text-sm text-gray-600 mt-1">Reason: {appeal.reviewerNote}</p>
                    )}
                </div>
            )}

            {/* OCR Result */}
            {appeal.ocrExtractedValue && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-6">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">OCR Extracted Value</h3>
                    <div className="flex items-center gap-6">
                        <div>
                            <span className="text-xs text-gray-500">Declared</span>
                            <p className="text-lg font-mono font-bold">${appeal.declaration.declaredValue.toLocaleString()}</p>
                        </div>
                        <span className="text-gray-300">→</span>
                        <div>
                            <span className="text-xs text-gray-500">OCR Extracted</span>
                            <p className="text-lg font-mono font-bold text-blue-600">${appeal.ocrExtractedValue.toLocaleString()}</p>
                        </div>
                        <div>
                            <span className="text-xs text-gray-500">Difference</span>
                            <p className={`text-lg font-mono font-bold ${Math.abs(appeal.ocrExtractedValue - appeal.declaration.declaredValue) / appeal.declaration.declaredValue > 0.1
                                    ? "text-red-600" : "text-emerald-600"
                                }`}>
                                {((appeal.ocrExtractedValue - appeal.declaration.declaredValue) / appeal.declaration.declaredValue * 100).toFixed(1)}%
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Uploaded docs */}
            {docs.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-6">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Submitted Documents ({docs.length})</h3>
                    <ul className="space-y-2">
                        {docs.map((d: any, i: number) => (
                            <li key={i} className="flex items-center gap-3 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                                <span className="text-lg">📄</span>
                                <span className="flex-1">{d.name}</span>
                                <span className="text-xs text-gray-400">{new Date(d.uploadedAt).toLocaleString()}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Client-side upload + SLA timer */}
            <AppealClient
                appealId={appeal.id}
                slaDeadline={appeal.slaDeadline.toISOString()}
                isPending={appeal.outcome === "PENDING"}
            />
        </div>
    );
}
