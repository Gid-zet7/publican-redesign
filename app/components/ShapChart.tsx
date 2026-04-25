"use client";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
    ResponsiveContainer, LabelList,
} from "recharts";

interface Feature {
    feature: string;
    value: number;
    direction: "increases_risk" | "reduces_risk";
}

export default function ShapChart({ features }: { features: Feature[] }) {
    if (!features?.length) return null;
    const data = features.map((f) => ({ ...f, absValue: Math.abs(f.value) }));

    return (
        <div className="w-full h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ left: 20, right: 40, top: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[-0.35, 0.35]} tickFormatter={(v: number) => v.toFixed(2)} />
                    <YAxis
                        type="category"
                        dataKey="feature"
                        width={200}
                        tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                        formatter={(value: number) => [value.toFixed(3), "SHAP value"]}
                        labelFormatter={(label: string) => label}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                        {data.map((entry, i) => (
                            <Cell
                                key={i}
                                fill={entry.direction === "increases_risk" ? "#f59e0b" : "#10b981"}
                            />
                        ))}
                        <LabelList
                            dataKey="value"
                            position="right"
                            formatter={(v: number) => v.toFixed(3)}
                            style={{ fontSize: 11, fill: "#64748b" }}
                        />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
