import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import MetricCard from "@/app/components/MetricCard";
import TrackBadge from "@/app/components/TrackBadge";
import StatusPill from "@/app/components/StatusPill";

export default async function DashboardPage() {
    const session = await getServerSession(authOptions);
    if (!session) redirect("/login");

    const declarations = await prisma.declaration.findMany({
        where: { importerId: (session.user as any).id },
        orderBy: { createdAt: "desc" },
        include: { appeal: true },
    });

    const total = declarations.length;
    const green = declarations.filter((d) => d.riskTrack === "GREEN").length;
    const amber = declarations.filter((d) => d.riskTrack === "AMBER").length;
    const red = declarations.filter((d) => d.riskTrack === "RED").length;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                    <p className="text-sm text-gray-500 mt-1">Your customs declarations overview</p>
                </div>
                <Link
                    href="/declarations/new"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                    + New Declaration
                </Link>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <MetricCard title="Total Declarations" value={total} />
                <MetricCard title="Green Track" value={green} color="text-emerald-600" subtitle="Auto-approved" />
                <MetricCard title="Amber Track" value={amber} color="text-amber-600" subtitle="Doc review" />
                <MetricCard title="Red Track" value={red} color="text-red-600" subtitle="Physical exam" />
            </div>

            {/* Declarations Table */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                    <h2 className="text-sm font-semibold text-gray-900">Recent Declarations</h2>
                </div>
                {declarations.length === 0 ? (
                    <div className="p-8 text-center text-gray-400 text-sm">
                        No declarations yet.{" "}
                        <Link href="/declarations/new" className="text-blue-600 hover:underline">Create one</Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">HS Code</th>
                                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Origin</th>
                                    <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Value (USD)</th>
                                    <th className="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">Track</th>
                                    <th className="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                                    <th className="px-5 py-3"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {declarations.map((d) => (
                                    <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-5 py-3 font-mono text-xs">{d.hsCode}</td>
                                        <td className="px-5 py-3 text-gray-600">{d.originCountry}</td>
                                        <td className="px-5 py-3 text-right font-mono">${d.declaredValue.toLocaleString()}</td>
                                        <td className="px-5 py-3 text-center"><TrackBadge track={d.riskTrack} /></td>
                                        <td className="px-5 py-3 text-center"><StatusPill status={d.status} /></td>
                                        <td className="px-5 py-3 text-gray-400 text-xs">{new Date(d.createdAt).toLocaleDateString()}</td>
                                        <td className="px-5 py-3">
                                            <Link href={`/declarations/${d.id}`} className="text-blue-600 hover:underline text-xs">
                                                View →
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
