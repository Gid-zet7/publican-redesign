"use client";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import TrackBadge from "@/app/components/TrackBadge";

const schema = z.object({
    hsCode: z.string().min(4, "HS code must be at least 4 characters"),
    originCountry: z.string().min(1, "Country of origin is required"),
    declaredValue: z.coerce.number().positive("Must be a positive number"),
    quantity: z.coerce.number().int().positive("Must be a positive integer"),
    supplierName: z.string().min(1, "Supplier name is required"),
});
type FormData = z.infer<typeof schema>;

export default function NewDeclarationPage() {
    const [step, setStep] = useState(1);
    const [riskEstimate, setRiskEstimate] = useState<any>(null);
    const [enrichment, setEnrichment] = useState<any>(null);
    const [submitting, setSubmitting] = useState(false);
    const router = useRouter();

    const { register, handleSubmit, watch, getValues, formState: { errors }, trigger } = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: { quantity: 1 },
    });

    const hsCode = watch("hsCode");
    const declaredValue = watch("declaredValue");
    const originCountry = watch("originCountry");

    // Live risk estimate
    useEffect(() => {
        if (!hsCode || !declaredValue || !originCountry) return;
        const t = setTimeout(async () => {
            try {
                const r = await fetch(`/api/score?hsCode=${hsCode}&declaredValue=${declaredValue}&origin=${originCountry}`);
                setRiskEstimate(await r.json());
            } catch { }
        }, 400);
        return () => clearTimeout(t);
    }, [hsCode, declaredValue, originCountry]);

    const goStep2 = async () => {
        const valid = await trigger();
        if (!valid) return;
        const v = getValues();
        const r = await fetch(`/api/enrich?hsCode=${v.hsCode}&declaredValue=${v.declaredValue}&origin=${v.originCountry}`);
        setEnrichment(await r.json());
        setStep(2);
    };

    const onSubmit = async () => {
        setSubmitting(true);
        const data = getValues();
        const r = await fetch("/api/declarations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        const result = await r.json();
        router.push(`/declarations/${result.id}`);
    };

    const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none";
    const labelClass = "block text-sm font-medium text-gray-700 mb-1";

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">New Declaration</h1>
            <p className="text-sm text-gray-500 mb-8">File a customs declaration in 3 steps</p>

            {/* Steps indicator */}
            <div className="flex items-center gap-2 mb-8">
                {[1, 2, 3].map((s) => (
                    <div key={s} className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${step >= s ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-400"
                            }`}>{s}</div>
                        {s < 3 && <div className={`w-12 h-0.5 ${step > s ? "bg-blue-600" : "bg-gray-200"}`} />}
                    </div>
                ))}
                <span className="text-xs text-gray-400 ml-2">
                    {step === 1 ? "Declaration Details" : step === 2 ? "Benchmark Review" : "Confirm & Submit"}
                </span>
            </div>

            {/* Step 1 */}
            {step === 1 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>HS Code</label>
                            <input {...register("hsCode")} className={inputClass} placeholder="8471.30" />
                            {errors.hsCode && <p className="text-red-500 text-xs mt-1">{errors.hsCode.message}</p>}
                        </div>
                        <div>
                            <label className={labelClass}>Country of Origin</label>
                            <input {...register("originCountry")} className={inputClass} placeholder="China" />
                            {errors.originCountry && <p className="text-red-500 text-xs mt-1">{errors.originCountry.message}</p>}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Declared Value (USD)</label>
                            <input type="number" step="0.01" {...register("declaredValue")} className={inputClass} placeholder="25000" />
                            {errors.declaredValue && <p className="text-red-500 text-xs mt-1">{errors.declaredValue.message}</p>}
                        </div>
                        <div>
                            <label className={labelClass}>Quantity</label>
                            <input type="number" {...register("quantity")} className={inputClass} placeholder="1" />
                            {errors.quantity && <p className="text-red-500 text-xs mt-1">{errors.quantity.message}</p>}
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Supplier Name</label>
                        <input {...register("supplierName")} className={inputClass} placeholder="Shenzhen Electronics Co." />
                        {errors.supplierName && <p className="text-red-500 text-xs mt-1">{errors.supplierName.message}</p>}
                    </div>

                    {/* Live risk estimate */}
                    {riskEstimate && (
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                            <p className="text-xs font-medium text-gray-500 mb-2">Live Risk Estimate</p>
                            <div className="flex items-center gap-4">
                                <div className="flex-1">
                                    <div className="w-full bg-gray-200 rounded-full h-3">
                                        <div
                                            className={`h-3 rounded-full transition-all ${riskEstimate.riskTrack === "GREEN" ? "bg-emerald-500" :
                                                    riskEstimate.riskTrack === "AMBER" ? "bg-amber-500" : "bg-red-500"
                                                }`}
                                            style={{ width: `${riskEstimate.riskScore * 100}%` }}
                                        />
                                    </div>
                                </div>
                                <span className="text-sm font-mono font-bold">{(riskEstimate.riskScore * 100).toFixed(1)}%</span>
                                <TrackBadge track={riskEstimate.riskTrack} />
                            </div>
                        </div>
                    )}

                    <button onClick={goStep2} className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                        Continue to Benchmark Review →
                    </button>
                </div>
            )}

            {/* Step 2 */}
            {step === 2 && enrichment && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-6">
                    <h2 className="text-lg font-semibold text-gray-900">Benchmark Comparison</h2>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-blue-50 rounded-lg p-4">
                            <p className="text-xs text-blue-600 font-medium">Your Declared Value</p>
                            <p className="text-2xl font-bold text-blue-900">${getValues("declaredValue").toLocaleString()}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-4">
                            <p className="text-xs text-gray-600 font-medium">Benchmark Value</p>
                            <p className="text-2xl font-bold text-gray-900">${enrichment.benchmarkValue.toLocaleString()}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                        <div className="bg-gray-50 rounded-lg p-3">
                            <p className="text-xs text-gray-500">Commodity Index</p>
                            <p className="font-semibold">{enrichment.commodityIndex}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                            <p className="text-xs text-gray-500">Freight Rate</p>
                            <p className="font-semibold">${enrichment.freightRate.toLocaleString()}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                            <p className="text-xs text-gray-500">Supplier Score</p>
                            <p className="font-semibold">{(enrichment.supplierScore * 100).toFixed(0)}%</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-xs font-medium text-gray-500 mb-2">Data Sources</p>
                        <ul className="space-y-1">
                            {enrichment.sources.map((s: any, i: number) => (
                                <li key={i} className="text-xs text-gray-400 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    {s.name}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="flex gap-3">
                        <button onClick={() => setStep(1)} className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                            ← Back
                        </button>
                        <button onClick={() => setStep(3)} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                            Continue to Confirm →
                        </button>
                    </div>
                </div>
            )}

            {/* Step 3 */}
            {step === 3 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-900">Confirm Declaration</h2>
                    <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-gray-500">HS Code</span><span className="font-mono">{getValues("hsCode")}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Origin</span><span>{getValues("originCountry")}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Value</span><span className="font-mono">${getValues("declaredValue").toLocaleString()}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Quantity</span><span>{getValues("quantity")}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Supplier</span><span>{getValues("supplierName")}</span></div>
                    </div>
                    {riskEstimate && (
                        <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-4">
                            <span className="text-sm text-gray-500">Estimated Risk:</span>
                            <span className="font-mono font-bold">{(riskEstimate.riskScore * 100).toFixed(1)}%</span>
                            <TrackBadge track={riskEstimate.riskTrack} />
                        </div>
                    )}
                    <div className="flex gap-3">
                        <button onClick={() => setStep(2)} className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                            ← Back
                        </button>
                        <button onClick={onSubmit} disabled={submitting} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors">
                            {submitting ? "Submitting…" : "Submit Declaration"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
