import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import TrackBadge from "@/app/components/TrackBadge";
import StatusPill from "@/app/components/StatusPill";
import ShapChart from "@/app/components/ShapChart";
import ReviewForm from "./ReviewForm";

export default async function ReviewerDeclarationPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "REVIEWER") redirect("/login");

    const { id } = await params;
    const declaration = await prisma.declaration.findUnique({
        where: { id },
        include: {
            appeal: true,
            importer: { select: { name: true, email: true } },
        },
    });
    if (!declaration) notFound();

    const shap = JSON.parse(declaration.shapExplanation);
    const docs = declaration.appeal ? JSON.parse(declaration.appeal.documents) : [];

    return (
        <div className="max-w-5xl mx-auto px-4 py-8">
            <Link href="/reviewer/queue" className="text-sm text-blue-600 hover:underline mb-4 inline-block">← Back to Queue</Link>

            <div className="flex items-center gap-3 mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Review Declaration</h1>
                <TrackBadge track={declaration.riskTrack} />
                <StatusPill status={declaration.status} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left column — details + SHAP */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Declaration fields */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-sm font-semibold text-gray-900 mb-4">Declaration Details</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            <div><span className="text-gray-500 block text-xs">Importer</span><span className="font-semibold">{declaration.importer.name}</span></div>
                            <div><span className="text-gray-500 block text-xs">Email</span><span className="text-gray-600">{declaration.importer.email}</span></div>
                            <div><span className="text-gray-500 block text-xs">HS Code</span><span className="font-mono font-semibold">{declaration.hsCode}</span></div>
                            <div><span className="text-gray-500 block text-xs">Origin</span><span className="font-semibold">{declaration.originCountry}</span></div>
                            <div><span className="text-gray-500 block text-xs">Declared Value</span><span className="font-mono font-semibold">${declaration.declaredValue.toLocaleString()}</span></div>
                            <div><span className="text-gray-500 block text-xs">Risk Score</span><span className="font-mono font-bold">{(declaration.riskScore * 100).toFixed(1)}%</span></div>
                            <div><span className="text-gray-500 block text-xs">Supplier</span><span>{declaration.supplierName || "—"}</span></div>
                            <div><span className="text-gray-500 block text-xs">Quantity</span><span>{declaration.quantity}</span></div>
                            <div><span className="text-gray-500 block text-xs">Filed</span><span className="text-gray-600 text-xs">{new Date(declaration.createdAt).toLocaleString()}</span></div>
                        </div>
                    </div>

                    {/* SHAP chart */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-sm font-semibold text-gray-900 mb-4">SHAP Explanation</h2>
                        <ShapChart features={shap} />
                    </div>

                    {/* OCR comparison */}
                    {declaration.appeal?.ocrExtractedValue && (
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                            <h2 className="text-sm font-semibold text-gray-900 mb-4">OCR vs Declared Value</h2>
                            <div className="flex items-center gap-8">
                                <div>
                                    <span className="text-xs text-gray-500">Declared</span>
                                    <p className="text-xl font-mono font-bold">${declaration.declaredValue.toLocaleString()}</p>
                                </div>
                                <span className="text-2xl text-gray-300">↔</span>
                                <div>
                                    <span className="text-xs text-gray-500">OCR Extracted</span>
                                    <p className="text-xl font-mono font-bold text-blue-600">${declaration.appeal.ocrExtractedValue.toLocaleString()}</p>
                                </div>
                                <div className={`px-3 py-1 rounded-lg text-sm font-bold ${Math.abs(declaration.appeal.ocrExtractedValue - declaration.declaredValue) / declaration.declaredValue > 0.1
                                        ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                                    }`}>
                                    {((declaration.appeal.ocrExtractedValue - declaration.declaredValue) / declaration.declaredValue * 100).toFixed(1)}%
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right column — documents + decision form */}
                <div className="space-y-6">
                    {/* Documents */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                        <h3 className="text-sm font-semibold text-gray-900 mb-3">Submitted Documents</h3>
                        {docs.length === 0 ? (
                            <p className="text-sm text-gray-400">No documents submitted yet</p>
                        ) : (
                            <ul className="space-y-2">
                                {docs.map((d: any, i: number) => (
                                    <li key={i} className="flex items-center gap-2 text-sm bg-gray-50 rounded-lg px-3 py-2">
                                        <span>📄</span>
                                        <span className="flex-1 truncate text-gray-700">{d.name}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Decision form */}
                    {declaration.appeal?.outcome === "PENDING" && (
                        <ReviewForm declarationId={declaration.id} />
                    )}

                    {declaration.appeal && declaration.appeal.outcome !== "PENDING" && (
                        <div className={`rounded-xl p-5 border ${declaration.appeal.outcome === "UPHELD"
                                ? "bg-emerald-50 border-emerald-200"
                                : "bg-red-50 border-red-200"
                            }`}>
                            <h3 className={`font-semibold text-sm ${declaration.appeal.outcome === "UPHELD" ? "text-emerald-800" : "text-red-800"
                                }`}>
                                Decision: {declaration.appeal.outcome}
                            </h3>
                            {declaration.appeal.wtoMethod && (
                                <p className="text-xs text-gray-600 mt-1">WTO Method: {declaration.appeal.wtoMethod}</p>
                            )}
                            {declaration.appeal.reviewerNote && (
                                <p className="text-xs text-gray-600 mt-1">{declaration.appeal.reviewerNote}</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
