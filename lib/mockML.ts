/* ── Mock ML layer ─────────────────────────────────────────── */

export interface ShapFeature {
    feature: string;
    value: number;
    direction: "increases_risk" | "reduces_risk";
}

function hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}

const FEATURES = [
    "Declared vs. benchmark price ratio",
    "Origin country risk profile",
    "Supplier historical accuracy",
    "HS code price variance",
    "Import frequency pattern",
];

export function scoreDeclaration(
    hsCode: string,
    declaredValue: number,
    origin: string,
): {
    riskScore: number;
    riskTrack: "GREEN" | "AMBER" | "RED";
    shapExplanation: ShapFeature[];
} {
    const hash = hashCode(`${hsCode}-${declaredValue}-${origin}`);
    const riskScore = Math.round(((hash % 1000) / 1000) * 1000) / 1000;

    let riskTrack: "GREEN" | "AMBER" | "RED" = "GREEN";
    if (riskScore >= 0.65) riskTrack = "RED";
    else if (riskScore >= 0.25) riskTrack = "AMBER";

    const shapExplanation: ShapFeature[] = FEATURES.map((feature, i) => {
        const seed = (hash + i * 137) % 600;
        const value = Math.round((seed - 300) / 10) / 100; // -0.30 to +0.30
        return { feature, value, direction: value >= 0 ? "increases_risk" : "reduces_risk" };
    });

    return { riskScore, riskTrack, shapExplanation };
}

export function mockOCR(declaredValue: number): number {
    return Math.round(declaredValue * (0.85 + Math.random() * 0.3) * 100) / 100;
}

export function mockEnrich(hsCode: string, origin: string, declaredValue: number) {
    const hash = hashCode(`${hsCode}-${origin}`);
    const benchmarkValue = Math.round(declaredValue * (0.8 + (hash % 80) / 100) * 100) / 100;
    return {
        benchmarkValue,
        commodityIndex: Math.round((hash % 200 + 50) * 10) / 10,
        freightRate: Math.round((hash % 3000 + 1000)),
        supplierScore: Math.round((hash % 100)) / 100,
        sources: [
            { name: "LME Metal Index", timestamp: new Date().toISOString() },
            { name: "UNCTAD Trade Database", timestamp: new Date().toISOString() },
            { name: "Ghana Port Authority Freight Schedule", timestamp: new Date().toISOString() },
        ],
    };
}
