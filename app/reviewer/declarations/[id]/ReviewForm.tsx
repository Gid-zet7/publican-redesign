"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const WTO_METHODS = [
    "Transaction Value",
    "Identical Goods",
    "Similar Goods",
    "Deductive",
    "Computed",
];

export default function ReviewForm({ declarationId }: { declarationId: string }) {
    const [wtoMethod, setWtoMethod] = useState("");
    const [note, setNote] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const router = useRouter();

    const submit = async (outcome: "UPHELD" | "REJECTED") => {
        if (!wtoMethod) { alert("Select a WTO valuation method"); return; }
        if (!note.trim()) { alert("Provide a reason"); return; }

        setSubmitting(true);
        await fetch(`/api/declarations/${declarationId}/review`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ outcome, wtoMethod, reviewerNote: note }),
        });
        router.refresh();
        setSubmitting(false);
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900">Reviewer Decision</h3>

            <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">WTO Valuation Method</label>
                <select
                    value={wtoMethod}
                    onChange={(e) => setWtoMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                    <option value="">Select method…</option>
                    {WTO_METHODS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                </select>
            </div>

            <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reason (mandatory)</label>
                <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    placeholder="Document your reasoning…"
                />
            </div>

            <div className="flex gap-2">
                <button
                    onClick={() => submit("UPHELD")}
                    disabled={submitting}
                    className="flex-1 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                >
                    ✓ Uphold
                </button>
                <button
                    onClick={() => submit("REJECTED")}
                    disabled={submitting}
                    className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                    ✗ Reject
                </button>
            </div>
        </div>
    );
}
