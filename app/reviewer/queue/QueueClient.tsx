"use client";
import { useState } from "react";
import Link from "next/link";
import TrackBadge from "@/app/components/TrackBadge";
import StatusPill from "@/app/components/StatusPill";
import SlaTimer from "@/app/components/SlaTimer";

interface QueueItem {
    id: string;
    importerName: string;
    hsCode: string;
    declaredValue: number;
    riskScore: number;
    riskTrack: string;
    status: string;
    slaDeadline: string | null;
    appealOutcome: string | null;
}

export default function QueueClient({ declarations }: { declarations: QueueItem[] }) {
    const [filter, setFilter] = useState<"ALL" | "AMBER" | "RED">("ALL");

    const filtered = filter === "ALL" ? declarations : declarations.filter((d) => d.riskTrack === filter);

    return (
        <>
            {/* Filters */}
            <div className="flex items-center gap-2 mb-6">
                {(["ALL", "AMBER", "RED"] as const).map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                    >
                        {f} {f !== "ALL" && `(${declarations.filter((d) => d.riskTrack === f).length})`}
                    </button>
                ))}
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Importer</th>
                                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">HS Code</th>
                                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Value</th>
                                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risk Score</th>
                                <th className="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">Track</th>
                                <th className="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">SLA</th>
                                <th className="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                                <th className="px-5 py-3"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filtered.map((d) => (
                                <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-5 py-3 font-medium text-gray-900">{d.importerName}</td>
                                    <td className="px-5 py-3 font-mono text-xs">{d.hsCode}</td>
                                    <td className="px-5 py-3 text-right font-mono">${d.declaredValue.toLocaleString()}</td>
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-24 bg-gray-200 rounded-full h-2">
                                                <div
                                                    className={`h-2 rounded-full ${d.riskTrack === "RED" ? "bg-red-500" : "bg-amber-500"
                                                        }`}
                                                    style={{ width: `${d.riskScore * 100}%` }}
                                                />
                                            </div>
                                            <span className="text-xs text-gray-500 font-mono">{(d.riskScore * 100).toFixed(0)}%</span>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3 text-center"><TrackBadge track={d.riskTrack} /></td>
                                    <td className="px-5 py-3 text-center">
                                        {d.slaDeadline ? <SlaTimer deadline={d.slaDeadline} /> : <span className="text-gray-400 text-xs">—</span>}
                                    </td>
                                    <td className="px-5 py-3 text-center"><StatusPill status={d.status} /></td>
                                    <td className="px-5 py-3">
                                        <Link href={`/reviewer/declarations/${d.id}`} className="text-blue-600 hover:underline text-xs">
                                            Review →
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr><td colSpan={8} className="px-5 py-8 text-center text-gray-400 text-sm">No declarations in queue</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
