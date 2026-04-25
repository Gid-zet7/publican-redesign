import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import TrackBadge from "@/app/components/TrackBadge";
import StatusPill from "@/app/components/StatusPill";
import ShapChart from "@/app/components/ShapChart";

export default async function DeclarationDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const declaration = await prisma.declaration.findUnique({
        where: { id },
        include: { appeal: true, importer: { select: { name: true } } },
    });
    if (!declaration) notFound();

    const shap = JSON.parse(declaration.shapExplanation);
    const sources = JSON.parse(declaration.benchmarkSources);

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <Link href="/dashboard" className="text-sm text-blue-600 hover:underline mb-4 inline-block">← Back to Dashboard</Link>

            <div className="flex items-center gap-3 mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Declaration Detail</h1>
                <TrackBadge track={declaration.riskTrack} />
                <StatusPill status={declaration.status} />
            </div>

            {/* Details grid */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div><span className="text-gray-500 block text-xs">HS Code</span><span className="font-mono font-semibold">{declaration.hsCode}</span></div>
                    <div><span className="text-gray-500 block text-xs">Origin</span><span className="font-semibold">{declaration.originCountry}</span></div>
                    <div><span className="text-gray-500 block text-xs">Declared Value</span><span className="font-mono font-semibold">${declaration.declaredValue.toLocaleString()}</span></div>
                    <div><span className="text-gray-500 block text-xs">Quantity</span><span className="font-semibold">{declaration.quantity}</span></div>
                    <div><span className="text-gray-500 block text-xs">Supplier</span><span className="font-semibold">{declaration.supplierName || "—"}</span></div>
                    <div><span className="text-gray-500 block text-xs">Risk Score</span><span className="font-mono font-semibold">{(declaration.riskScore * 100).toFixed(1)}%</span></div>
                    <div><span className="text-gray-500 block text-xs">Filed</span><span className="text-gray-600">{new Date(declaration.createdAt).toLocaleString()}</span></div>
                    {declaration.resolvedAt && (
                        <div><span className="text-gray-500 block text-xs">Resolved</span><span className="text-gray-600">{new Date(declaration.resolvedAt).toLocaleString()}</span></div>
                    )}
                </div>
            </div>

            {/* SHAP Chart */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
                <h2 className="text-sm font-semibold text-gray-900 mb-4">SHAP Feature Contributions</h2>
                <p className="text-xs text-gray-400 mb-4">Each bar shows a feature&apos;s contribution to the risk score. Green = reduces risk, Amber = increases risk.</p>
                <ShapChart features={shap} />
            </div>

            {/* Benchmark Sources */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
                <h2 className="text-sm font-semibold text-gray-900 mb-3">Benchmark Data Sources</h2>
                <ul className="space-y-2">
                    {sources.map((s: any, i: number) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            {s.name}
                            <span className="text-xs text-gray-400 ml-auto">{new Date(s.timestamp).toLocaleDateString()}</span>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Appeal CTA */}
            {declaration.riskTrack !== "GREEN" && declaration.appeal && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
                    <h3 className="text-lg font-semibold text-amber-900 mb-2">Declaration Under Review</h3>
                    <p className="text-sm text-amber-700 mb-4">
                        Submit supporting documents (invoices, bank transfers, freight records) to appeal this valuation.
                    </p>
                    <Link
                        href={`/appeals/${declaration.appeal.id}`}
                        className="inline-flex px-6 py-2.5 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 transition-colors"
                    >
                        Submit Appeal Evidence →
                    </Link>
                </div>
            )}
        </div>
    );
}
