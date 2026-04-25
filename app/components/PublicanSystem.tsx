"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Image from "next/image";

/* ═══════════════════════════════════════════════════════
   DATA — every clickable node in the architecture
   ═══════════════════════════════════════════════════════ */

interface NodeInfo {
    id: string;
    title: string;
    subtitle: string;
    icon: string;
    layerLabel: string;
    accentClass: string; // tailwind border/text color
    glowClass: string;
    description: string;
    bullets: string[];
    technical: string;
}

const NODES: Record<string, NodeInfo> = {
    icums: {
        id: "icums",
        title: "ICUMS Declaration Submission",
        subtitle: "Import entry point",
        icon: "📋",
        layerLabel: "Entry",
        accentClass: "border-blue-400 text-blue-400",
        glowClass: "shadow-blue-500/20",
        description:
            "The importer or clearing agent files a customs declaration via Ghana's Integrated Customs Management System. This submission is the raw input — a thin record that the redesigned pipeline intercepts before any valuation logic runs.",
        bullets: [
            "Item description & HS (Harmonised System) code",
            "Country of origin & port of loading",
            "Declared customs value (CIF)",
            "Consignee & importer entity identifiers",
            "Freight and insurance declarations",
        ],
        technical:
            "In the current Publican system, this 5-field record is compared directly against flat benchmark tables — a method too crude for accurate risk assessment. The redesign treats this submission purely as a data-capture event, deferring all analytical work to the enrichment pipeline.",
    },
    enrichment: {
        id: "enrichment",
        title: "Data Enrichment Pipeline",
        subtitle: "5 fields → 40–60 feature vector",
        icon: "🔄",
        layerLabel: "Layer 1",
        accentClass: "border-cyan-400 text-cyan-400",
        glowClass: "shadow-cyan-500/20",
        description:
            "Before any ML model sees a declaration, the raw ICUMS submission is enriched with external data sources. This transforms a thin record into a rich, multi-dimensional feature vector that enables genuinely accurate risk differentiation.",
        bullets: [
            "Real-time commodity prices — LME (metals), USDA (agricultural), UNCTAD (general trade)",
            "Shipping route freight benchmarks — port-of-origin to Tema/Takoradi standard container rates",
            "Supplier reputation scores — built from historical declaration accuracy across all importers using that supplier",
            "Transaction linkage graphs — entity-resolution connecting the importer to their full shipment history",
            "HS code cross-reference with product-specific price distributions",
        ],
        technical:
            "The enrichment pipeline is the foundation of accurate risk scoring. By incorporating real-time market data, historical patterns, and entity relationships, the model can distinguish between genuinely low-cost goods and suspicious under-invoicing — something a flat benchmark table cannot do. Output: 40–60 feature vector per declaration.",
    },
    risk_engine: {
        id: "risk_engine",
        title: "Risk Scoring Engine",
        subtitle: "Calibrated probability, not a 'correct value'",
        icon: "🧠",
        layerLabel: "Layer 2",
        accentClass: "border-purple-400 text-purple-400",
        glowClass: "shadow-purple-500/20",
        description:
            "The core architectural change: the ML model outputs a risk score (0.0–1.0) with a calibrated confidence interval — not a 'correct value'. This score routes the declaration into one of three tracks. The model never determines value; it identifies risk.",
        bullets: [
            "Gradient-boosted ensemble — XGBoost or LightGBM (interpretable, fast, no GPU required)",
            "Calibrated probability via Platt scaling or isotonic regression post-processing",
            "Every prediction accompanied by SHAP explanation: top 5 features, direction & magnitude",
            "Confidence interval quantifies model uncertainty for each individual prediction",
            "Threshold routing: GREEN (< 0.25), AMBER (0.25–0.65), RED (> 0.65)",
        ],
        technical:
            "Critical technical decisions: calibrated probability outputs (not raw scores), SHAP explanation generation built into the prediction service (not as an afterthought), and threshold tuning based on actual reviewer outcomes. The model should handle mixed feature types well and remain interpretable for regulatory audit.",
    },
    green_track: {
        id: "green_track",
        title: "GREEN Track — Auto-Approve",
        subtitle: "Risk score < 0.25",
        icon: "✅",
        layerLabel: "Track",
        accentClass: "border-green-400 text-green-400",
        glowClass: "shadow-green-500/20",
        description:
            "Declarations scoring below 0.25 are auto-approved. Duties are calculated on the declared transaction value with no hold and no further action. This should represent 70–80% of total volume at a well-tuned threshold.",
        bullets: [
            "Immediate release — no documentary hold, no physical exam",
            "Duties computed on declared value (WTO Transaction Value method)",
            "Target volume: 70–80% of all declarations",
            "Minimal friction for legitimate, low-risk trade",
            "Full audit trail retained for retrospective analysis",
        ],
        technical:
            "The green channel is essential for commercial viability. If the risk model is properly calibrated, the vast majority of trade should flow through unimpeded. The 70–80% target is achievable within 6–12 months of threshold tuning against actual review outcomes.",
    },
    amber_track: {
        id: "amber_track",
        title: "AMBER Track — Documentary Review",
        subtitle: "Risk score 0.25–0.65",
        icon: "📄",
        layerLabel: "Track",
        accentClass: "border-amber-400 text-amber-400",
        glowClass: "shadow-amber-500/20",
        description:
            "Declarations in the amber band trigger a documentary evidence request. The importer has 48–72 hours to submit supporting documents. Automated OCR extracts values from submitted PDFs and cross-checks against the declaration.",
        bullets: [
            "Hold release pending evidentiary submission (48–72 hour window)",
            "Required documents: supplier invoice, freight waybill, bank transfer confirmation",
            "Automated OCR extracts structured data from submitted PDFs",
            "Cross-check extracted values against declaration — if validated, auto-release",
            "If gap persists after document review, escalate to human reviewer",
        ],
        technical:
            "The amber track is the middle ground — neither auto-approve nor full physical inspection. The OCR pipeline should use a combination of template-based extraction (for standardised invoice formats) and ML-based extraction (for unstructured documents). The 48–72 hour SLA prevents indefinite holds that damage cash flow.",
    },
    red_track: {
        id: "red_track",
        title: "RED Track — Physical Examination",
        subtitle: "Risk score > 0.65",
        icon: "🔴",
        layerLabel: "Track",
        accentClass: "border-red-400 text-red-400",
        glowClass: "shadow-red-500/20",
        description:
            "The highest-risk declarations are flagged for physical examination and mandatory human review. This is the only track where GRA can legitimately apply an alternative WTO valuation method — and only after the examiner documents the specific legal basis.",
        bullets: [
            "Physical examination of goods at port",
            "Mandatory human reviewer assignment with SLA enforcement",
            "Only track where alternative WTO valuation method can be applied",
            "Examiner must cite specific WTO article & method (identical/similar goods, deductive, computed)",
            "Target volume: top 5% initially, adjusting based on calibration",
        ],
        technical:
            "This is the legally critical track. Only a documented human decision, citing a specific WTO Customs Valuation Agreement article, can trigger an alternative valuation method. The examiner's decision must record: which of the six WTO methods applies, why Transaction Value was rejected, and the evidence supporting the alternative value.",
    },
    transparency: {
        id: "transparency",
        title: "Transparency & Appeal API",
        subtitle: "Machine-readable explanations + SLA-enforced appeals",
        icon: "🔍",
        layerLabel: "Layer 3",
        accentClass: "border-amber-400 text-amber-400",
        glowClass: "shadow-amber-500/20",
        description:
            "Every flagged declaration gets a machine-readable explanation object generated at the time of flagging — not reconstructed later. The appeal endpoint provides structured submission, automated reconciliation, and SLA-enforced review queues.",
        bullets: [
            "Explanation object: risk score, confidence interval, SHAP feature importances",
            "Benchmark sources with retrieval timestamps for full auditability",
            "Intended valuation method stated upfront if declaration isn't resolved by documents",
            "Appeal endpoint: multipart form data (invoices, bank records, freight docs)",
            "Automated reconciliation report comparing extracted vs. declared values",
            "Reviewer queue with SLA timers — auto-escalation if window expires",
            "All reviewer decisions logged with mandatory reason codes → WTO audit trail",
        ],
        technical:
            "This layer is where the current Publican system is most broken. The redesign requires that every explanation object is generated synchronously with the flagging decision — no retroactive justifications. The appeal API must accept standard document formats, run OCR extraction, generate a structured reconciliation report, and route to a reviewer queue. If a reviewer doesn't act within the SLA window, the declaration auto-escalates to a senior reviewer.",
    },
    feedback: {
        id: "feedback",
        title: "Feedback Loop & Continuous Retraining",
        subtitle: "Every disposition improves the model",
        icon: "♻️",
        layerLabel: "Layer 4",
        accentClass: "border-emerald-400 text-emerald-400",
        glowClass: "shadow-emerald-500/20",
        description:
            "Every final disposition — whether the declared value was ultimately upheld, adjusted, or proven fraudulent — feeds back into the training data. This continuous loop is what makes the model improve over time rather than calcifying around stale benchmarks.",
        bullets: [
            "Upheld declarations (importer evidence validated) → negative examples for risk model",
            "Confirmed fraud (seizures, penalties) → strong positive examples",
            "HS code misclassifications flagged by reviewers → routed to benchmark team for remapping",
            "Continuous retraining cycle every 2–4 weeks with new disposition data",
            "Over 6–12 months: dramatic reduction in both false positives and false negatives",
        ],
        technical:
            "The feedback loop is what most customs AI implementations get wrong. Without it, the model degrades as trade patterns shift. The retraining pipeline should use incremental learning on the latest dispositions while maintaining a holdout validation set from earlier periods to detect distribution shift. Reviewer reason codes become labelled training data automatically.",
    },
};

/* ═══════════════════════════════════════════════════════
   PHASE DATA
   ═══════════════════════════════════════════════════════ */

interface Phase {
    id: number;
    title: string;
    duration: string;
    description: string;
    milestones: string[];
    color: string;
}

const PHASES: Phase[] = [
    {
        id: 1,
        title: "Shadow Mode",
        duration: "3–4 months",
        description:
            "Deploy enrichment pipeline and risk scorer alongside existing Publican. Score every declaration but make no binding decisions — accumulate calibration data.",
        milestones: [
            "Enrichment pipeline live on all ICUMS submissions",
            "Risk scorer running in shadow mode (no commercial impact)",
            "Calibration data accumulation begins",
            "Identify where current Publican thresholds are miscalibrated",
        ],
        color: "cyan",
    },
    {
        id: 2,
        title: "Three-Track Routing",
        duration: "2–3 months",
        description:
            "Introduce GREEN/AMBER/RED track routing with conservative thresholds (only top 5% go RED). Deploy the Transparency & Appeal API.",
        milestones: [
            "Three-track routing live with conservative thresholds",
            "Transparency API deployed — explanation objects generated for all flags",
            "Appeal endpoint operational with SLA enforcement",
            "Reviewer queue and reason-code logging active",
        ],
        color: "purple",
    },
    {
        id: 3,
        title: "Calibration & Retraining",
        duration: "Ongoing",
        description:
            "Threshold tuning based on actual reviewer outcomes. First retraining cycle. Continuous improvement loop operational.",
        milestones: [
            "Threshold tuning based on reviewer disposition data",
            "First model retraining cycle completed",
            "False positive and false negative rates measured and improving",
            "Feedback loop fully operational — self-improving system",
        ],
        color: "amber",
    },
];

/* ═══════════════════════════════════════════════════════
   SUB-COMPONENTS
   ═══════════════════════════════════════════════════════ */

/* ── Connector Line ── */
function Connector({ height = 32 }: { height?: number }) {
    return <div className="connector-v" style={{ height }} />;
}

/* ── Diagram Node Button ── */
function DiagramNode({
    node,
    isActive,
    onClick,
    className = "",
}: {
    node: NodeInfo;
    isActive: boolean;
    onClick: () => void;
    className?: string;
}) {
    return (
        <button
            id={`node-${node.id}`}
            onClick={onClick}
            className={`
        node-interactive glass rounded-2xl px-6 py-5 text-left w-full max-w-lg
        ${node.accentClass.split(" ")[0]}
        ${isActive ? "node-selected" : ""}
        hover:${node.glowClass}
        ${className}
      `}
        >
            <div className="flex items-start gap-4">
                <span className="text-3xl flex-shrink-0 mt-0.5">{node.icon}</span>
                <div className="min-w-0">
                    <span
                        className={`text-[10px] uppercase tracking-widest font-semibold ${node.accentClass.split(" ")[1]} opacity-80`}
                    >
                        {node.layerLabel}
                    </span>
                    <h3 className="text-base font-semibold text-white mt-0.5 leading-snug">
                        {node.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1">{node.subtitle}</p>
                </div>
                <svg
                    className="w-4 h-4 text-slate-500 flex-shrink-0 ml-auto mt-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5l7 7-7 7"
                    />
                </svg>
            </div>
        </button>
    );
}

/* ── Track Card (GREEN / AMBER / RED) ── */
function TrackCard({
    node,
    isActive,
    onClick,
    trackColor,
    percentage,
}: {
    node: NodeInfo;
    isActive: boolean;
    onClick: () => void;
    trackColor: string;
    percentage: string;
}) {
    const borderMap: Record<string, string> = {
        green: "border-green-500/50 hover:border-green-400",
        amber: "border-amber-500/50 hover:border-amber-400",
        red: "border-red-500/50 hover:border-red-400",
    };
    const bgMap: Record<string, string> = {
        green: "from-green-500/10 to-green-900/5",
        amber: "from-amber-500/10 to-amber-900/5",
        red: "from-red-500/10 to-red-900/5",
    };
    const textMap: Record<string, string> = {
        green: "text-green-400",
        amber: "text-amber-400",
        red: "text-red-400",
    };
    const glowMap: Record<string, string> = {
        green: "shadow-green-500/15",
        amber: "shadow-amber-500/15",
        red: "shadow-red-500/15",
    };

    return (
        <button
            id={`node-${node.id}`}
            onClick={onClick}
            className={`
        node-interactive rounded-2xl px-5 py-5 text-left w-full
        border bg-gradient-to-b backdrop-blur-md
        ${borderMap[trackColor]}
        ${bgMap[trackColor]}
        ${isActive ? `shadow-lg ${glowMap[trackColor]}` : ""}
      `}
        >
            <div className="flex flex-col items-center text-center gap-2">
                <span className="text-2xl">{node.icon}</span>
                <span
                    className={`text-2xl font-bold font-mono ${textMap[trackColor]}`}
                >
                    {percentage}
                </span>
                <h4 className="text-sm font-semibold text-white leading-snug">
                    {node.title.replace(/^(GREEN|AMBER|RED)\sTrack\s—\s/, "")}
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                    {node.subtitle}
                </p>
            </div>
        </button>
    );
}

/* ── Detail Panel (slide-in) ── */
function DetailPanel({
    node,
    onClose,
}: {
    node: NodeInfo;
    onClose: () => void;
}) {
    const panelRef = useRef<HTMLDivElement>(null);

    // close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [onClose]);

    return (
        <div
            className="detail-overlay fixed inset-0 z-50 flex justify-end"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

            {/* Panel */}
            <div
                ref={panelRef}
                className="detail-panel relative w-full max-w-xl bg-[#0a1020] border-l border-slate-700/50 overflow-y-auto"
            >
                {/* Header */}
                <div className="sticky top-0 z-10 bg-[#0a1020]/95 backdrop-blur-md border-b border-slate-700/30 px-8 py-5 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">{node.icon}</span>
                        <div>
                            <span
                                className={`text-[10px] uppercase tracking-widest font-semibold ${node.accentClass.split(" ")[1]}`}
                            >
                                {node.layerLabel}
                            </span>
                            <h2 className="text-lg font-bold text-white leading-snug mt-0.5">
                                {node.title}
                            </h2>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors text-slate-400 hover:text-white"
                        aria-label="Close detail panel"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div className="px-8 py-6 space-y-8">
                    {/* Description */}
                    <div className="animate-fadeInUp">
                        <p className="text-slate-300 leading-relaxed text-[15px]">
                            {node.description}
                        </p>
                    </div>

                    {/* Key Components */}
                    <div className="animate-fadeInUp delay-100">
                        <h3 className="text-xs uppercase tracking-widest font-semibold text-slate-500 mb-4">
                            Key Components
                        </h3>
                        <ul className="space-y-3">
                            {node.bullets.map((b, i) => (
                                <li key={i} className="flex items-start gap-3 text-sm">
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0 ${node.accentClass.includes("cyan")
                                                ? "bg-cyan-400"
                                                : node.accentClass.includes("purple")
                                                    ? "bg-purple-400"
                                                    : node.accentClass.includes("blue")
                                                        ? "bg-blue-400"
                                                        : node.accentClass.includes("green")
                                                            ? "bg-green-400"
                                                            : node.accentClass.includes("amber")
                                                                ? "bg-amber-400"
                                                                : node.accentClass.includes("red")
                                                                    ? "bg-red-400"
                                                                    : "bg-emerald-400"
                                            }`}
                                    />
                                    <span className="text-slate-300 leading-relaxed">{b}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Technical Notes */}
                    <div className="animate-fadeInUp delay-200">
                        <h3 className="text-xs uppercase tracking-widest font-semibold text-slate-500 mb-4">
                            Technical Notes
                        </h3>
                        <div className="glass rounded-xl p-5 border-l-2 border-slate-600/50">
                            <p className="text-sm text-slate-400 leading-relaxed font-mono">
                                {node.technical}
                            </p>
                        </div>
                    </div>

                    {/* WTO Compliance Note (for specific nodes) */}
                    {(node.id === "red_track" || node.id === "transparency" || node.id === "risk_engine") && (
                        <div className="animate-fadeInUp delay-300">
                            <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-5">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="text-amber-400 text-sm">⚖️</span>
                                    <h4 className="text-xs uppercase tracking-widest font-semibold text-amber-400">
                                        WTO Compliance
                                    </h4>
                                </div>
                                <p className="text-sm text-amber-300/70 leading-relaxed">
                                    {node.id === "risk_engine"
                                        ? "The model identifies risk — it never determines value. This separation is what makes the system legally defensible under the WTO Agreement on Customs Valuation."
                                        : node.id === "red_track"
                                            ? "Alternative valuation methods (Articles 2–7 of the WTO Customs Valuation Agreement) can only be applied in this track, by a human examiner, with documented legal justification."
                                            : "Machine-readable explanation objects and mandatory reason codes create the audit trail required by WTO Article 11 (right of appeal) and Article 16 (right to explanation)."}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/* ── Phase Card ── */
function PhaseCard({ phase, index }: { phase: Phase; index: number }) {
    const colorMap: Record<string, { border: string; text: string; bg: string; dot: string }> = {
        cyan: { border: "border-cyan-500/40", text: "text-cyan-400", bg: "bg-cyan-500/10", dot: "bg-cyan-400" },
        purple: { border: "border-purple-500/40", text: "text-purple-400", bg: "bg-purple-500/10", dot: "bg-purple-400" },
        amber: { border: "border-amber-500/40", text: "text-amber-400", bg: "bg-amber-500/10", dot: "bg-amber-400" },
    };
    const c = colorMap[phase.color];

    return (
        <div
            className={`animate-fadeInUp glass rounded-2xl p-6 border ${c.border} flex-1 min-w-[280px]`}
            style={{ animationDelay: `${index * 150}ms` }}
        >
            <div className="flex items-center gap-3 mb-4">
                <div className={`w-8 h-8 rounded-full ${c.bg} flex items-center justify-center`}>
                    <span className={`text-sm font-bold ${c.text}`}>{phase.id}</span>
                </div>
                <div>
                    <h4 className="text-sm font-bold text-white">{phase.title}</h4>
                    <span className={`text-xs font-mono ${c.text}`}>{phase.duration}</span>
                </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
                {phase.description}
            </p>
            <ul className="space-y-2">
                {phase.milestones.map((m, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-500">
                        <span className={`w-1 h-1 rounded-full mt-1.5 flex-shrink-0 ${c.dot}`} />
                        <span>{m}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */

export default function PublicanSystem() {
    const [activeNode, setActiveNode] = useState<string | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setIsVisible(true);
    }, []);

    const handleNodeClick = useCallback((id: string) => {
        setActiveNode(id);
    }, []);

    const handleClose = useCallback(() => {
        setActiveNode(null);
    }, []);

    const activeNodeData = activeNode ? NODES[activeNode] : null;

    return (
        <div className="relative min-h-screen overflow-x-hidden">

            {/* ── HERO ── */}
            <section id="hero" className="relative min-h-[90vh] flex flex-col items-center justify-center px-6 overflow-hidden">
                {/* Background */}
                <div className="absolute inset-0 z-0">
                    <Image
                        src="/hero-bg.png"
                        alt=""
                        fill
                        className="object-cover opacity-20"
                        priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#060b18]/60 via-[#060b18]/40 to-[#060b18]" />
                </div>

                {/* Grid overlay */}
                <div className="absolute inset-0 dot-bg opacity-40 z-[1]" />

                {/* Content */}
                <div className={`relative z-10 text-center max-w-3xl transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs text-slate-400 font-mono mb-8 border border-slate-700/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        System Architecture v2.0
                    </div>

                    <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
                        <span className="gradient-text">Publican AI</span>
                        <br />
                        <span className="text-white">Redesigned</span>
                    </h1>

                    <p className="text-lg text-slate-400 max-w-xl mx-auto leading-relaxed mb-4">
                        A risk-scoring architecture that separates fraud detection from value
                        determination — WTO-compliant, transparent, and commercially viable.
                    </p>

                    <p className="text-sm text-slate-500 max-w-md mx-auto mb-10">
                        Ghana Revenue Authority · Customs Division · AI Modernisation Programme
                    </p>

                    <a
                        href="#architecture"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-all hover:shadow-lg hover:shadow-blue-500/25"
                    >
                        Explore the Architecture
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                    </a>
                </div>

                {/* Scroll indicator */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 animate-float">
                    <div className="w-6 h-10 rounded-full border-2 border-slate-600 flex items-start justify-center p-1.5">
                        <div className="w-1 h-2.5 rounded-full bg-slate-500 animate-pulse" />
                    </div>
                </div>
            </section>

            {/* ── PROBLEM STATEMENT ── */}
            <section className="relative py-20 px-6">
                <div className="max-w-3xl mx-auto text-center">
                    <span className="text-xs uppercase tracking-widest text-red-400 font-semibold">
                        The Root Problem
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mt-4 mb-6 leading-snug">
                        Publican conflates two distinct tasks
                    </h2>
                    <p className="text-slate-400 leading-relaxed text-base max-w-2xl mx-auto mb-8">
                        Fraud detection and value determination need to be separate services
                        with separate models, separate confidence thresholds, and separate
                        legal consequences. A single ML model doing both creates the WTO
                        conflict — you can&apos;t simultaneously be a risk scorer and a
                        statutory valuation authority.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
                        <div className="glass rounded-xl p-4 border border-red-500/20">
                            <span className="text-red-400 text-sm font-semibold">❌ Current</span>
                            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                                Single model overrides transaction value. Opaque benchmarks. No
                                explanation. Burden on trader.
                            </p>
                        </div>
                        <div className="glass rounded-xl p-4 border border-emerald-500/20">
                            <span className="text-emerald-400 text-sm font-semibold">✓ Redesigned</span>
                            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                                Risk score routes declarations. Human decides value. SHAP
                                explains. SLA enforces. Model learns.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── ARCHITECTURE DIAGRAM ── */}
            <section id="architecture" className="relative py-16 px-6">
                <div className="max-w-2xl mx-auto">
                    {/* Section header */}
                    <div className="text-center mb-12">
                        <span className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                            Interactive Diagram
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-3 mb-3">
                            System Architecture
                        </h2>
                        <p className="text-sm text-slate-500">
                            Click any node to explore its design in detail
                        </p>
                    </div>

                    {/* ── Flow: ICUMS ── */}
                    <div className="flex flex-col items-center">
                        <DiagramNode
                            node={NODES.icums}
                            isActive={activeNode === "icums"}
                            onClick={() => handleNodeClick("icums")}
                        />

                        <Connector height={40} />

                        {/* ── Flow: Enrichment ── */}
                        <DiagramNode
                            node={NODES.enrichment}
                            isActive={activeNode === "enrichment"}
                            onClick={() => handleNodeClick("enrichment")}
                        />

                        {/* Enrichment sub-items */}
                        <div className="w-full max-w-lg mt-4 mb-2">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {[
                                    { icon: "📊", label: "Commodity\nPrices" },
                                    { icon: "🚢", label: "Freight\nBenchmarks" },
                                    { icon: "⭐", label: "Supplier\nScores" },
                                    { icon: "🔗", label: "Transaction\nGraphs" },
                                ].map((item, i) => (
                                    <div
                                        key={i}
                                        className="glass rounded-xl py-3 px-2 text-center border border-cyan-500/15"
                                    >
                                        <span className="text-xl">{item.icon}</span>
                                        <p className="text-[10px] text-slate-500 mt-1 whitespace-pre-line leading-tight">
                                            {item.label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <Connector height={40} />

                        {/* ── Flow: Risk Engine ── */}
                        <DiagramNode
                            node={NODES.risk_engine}
                            isActive={activeNode === "risk_engine"}
                            onClick={() => handleNodeClick("risk_engine")}
                        />

                        {/* Branch indicator */}
                        <div className="w-full max-w-lg mt-2 mb-2 relative">
                            <div className="connector-v-solid mx-auto h-6" />
                            <div className="flex items-center justify-center">
                                <div className="h-[2px] w-full max-w-md bg-gradient-to-r from-transparent via-slate-600/30 to-transparent" />
                            </div>
                        </div>

                        {/* ── Flow: Three Tracks ── */}
                        <div className="w-full max-w-lg">
                            <div className="grid grid-cols-3 gap-3">
                                <TrackCard
                                    node={NODES.green_track}
                                    isActive={activeNode === "green_track"}
                                    onClick={() => handleNodeClick("green_track")}
                                    trackColor="green"
                                    percentage="70–80%"
                                />
                                <TrackCard
                                    node={NODES.amber_track}
                                    isActive={activeNode === "amber_track"}
                                    onClick={() => handleNodeClick("amber_track")}
                                    trackColor="amber"
                                    percentage="15–25%"
                                />
                                <TrackCard
                                    node={NODES.red_track}
                                    isActive={activeNode === "red_track"}
                                    onClick={() => handleNodeClick("red_track")}
                                    trackColor="red"
                                    percentage="~5%"
                                />
                            </div>
                        </div>

                        {/* Merge indicator */}
                        <div className="w-full max-w-lg mt-2 mb-2 relative">
                            <div className="flex items-center justify-center">
                                <div className="h-[2px] w-full max-w-md bg-gradient-to-r from-transparent via-slate-600/30 to-transparent" />
                            </div>
                            <div className="connector-v-solid mx-auto h-6" />
                        </div>

                        {/* ── Flow: Transparency ── */}
                        <DiagramNode
                            node={NODES.transparency}
                            isActive={activeNode === "transparency"}
                            onClick={() => handleNodeClick("transparency")}
                        />

                        {/* Transparency sub-items */}
                        <div className="w-full max-w-lg mt-4 mb-2">
                            <div className="grid grid-cols-3 gap-2">
                                {[
                                    { icon: "📖", label: "SHAP\nExplanations" },
                                    { icon: "📃", label: "OCR\nExtraction" },
                                    { icon: "⏱️", label: "SLA\nEnforcement" },
                                ].map((item, i) => (
                                    <div
                                        key={i}
                                        className="glass rounded-xl py-3 px-2 text-center border border-amber-500/15"
                                    >
                                        <span className="text-xl">{item.icon}</span>
                                        <p className="text-[10px] text-slate-500 mt-1 whitespace-pre-line leading-tight">
                                            {item.label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <Connector height={40} />

                        {/* ── Flow: Feedback Loop ── */}
                        <DiagramNode
                            node={NODES.feedback}
                            isActive={activeNode === "feedback"}
                            onClick={() => handleNodeClick("feedback")}
                        />

                        {/* Feedback arrow back up */}
                        <div className="w-full max-w-lg mt-4 mb-2 flex justify-center">
                            <div className="glass rounded-xl py-3 px-5 border border-emerald-500/15 flex items-center gap-3">
                                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v3m-6-4l4 4m0 0l4-4" />
                                </svg>
                                <span className="text-[11px] text-slate-500">
                                    Dispositions feed back into enrichment &amp; retraining
                                </span>
                                <svg className="w-4 h-4 text-emerald-400 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── IMPLEMENTATION PHASES ── */}
            <section id="phases" className="relative py-20 px-6">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-12">
                        <span className="text-xs uppercase tracking-widest text-purple-400 font-semibold">
                            Rollout Strategy
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-3 mb-3">
                            Implementation Phases
                        </h2>
                        <p className="text-sm text-slate-500 max-w-lg mx-auto">
                            Phased deployment starting with shadow mode — accumulate data before
                            making binding decisions
                        </p>
                    </div>

                    {/* Phase progress bar */}
                    <div className="max-w-2xl mx-auto mb-10">
                        <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                            <div className="h-full w-full phase-line rounded-full" />
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row gap-4">
                        {PHASES.map((p, i) => (
                            <PhaseCard key={p.id} phase={p} index={i} />
                        ))}
                    </div>
                </div>
            </section>

            {/* ── CRITICAL DECISIONS ── */}
            <section className="relative py-20 px-6 border-t border-slate-800/50">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-10">
                        <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
                            Make or Break
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-3 mb-3">
                            Critical Technical Decisions
                        </h2>
                    </div>

                    <div className="space-y-4">
                        {[
                            {
                                icon: "📐",
                                title: "Calibrated Probabilities",
                                desc: "Platt scaling or isotonic regression on model outputs. Raw scores are meaningless for threshold-based routing — calibrated probabilities let you set thresholds with statistical guarantees.",
                                color: "border-cyan-500/30",
                            },
                            {
                                icon: "🔬",
                                title: "SHAP in the Prediction Service",
                                desc: "Build SHAP explanation generation into the prediction pipeline from day one. Retrofitting explainability onto an opaque model is what created Publican's transparency problem in the first place.",
                                color: "border-purple-500/30",
                            },
                            {
                                icon: "⏰",
                                title: "SLA Enforcement from Day One",
                                desc: "The reviewer queue must have strict SLA timers with auto-escalation from launch. Without enforcement, review backlogs will recreate the same cash-flow pressure the redesign is meant to solve.",
                                color: "border-amber-500/30",
                            },
                        ].map((item, i) => (
                            <div
                                key={i}
                                className={`glass rounded-2xl p-6 border ${item.color} animate-fadeInUp`}
                                style={{ animationDelay: `${i * 100}ms` }}
                            >
                                <div className="flex items-start gap-4">
                                    <span className="text-2xl flex-shrink-0">{item.icon}</span>
                                    <div>
                                        <h4 className="text-sm font-bold text-white mb-1">
                                            {item.title}
                                        </h4>
                                        <p className="text-sm text-slate-400 leading-relaxed">
                                            {item.desc}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── FOOTER ── */}
            <footer className="border-t border-slate-800/50 py-10 px-6">
                <div className="max-w-3xl mx-auto text-center">
                    <p className="text-xs text-slate-600">
                        Publican AI System Architecture · Ghana Revenue Authority ·
                        Customs Division · {new Date().getFullYear()}
                    </p>
                    <p className="text-[10px] text-slate-700 mt-2">
                        This architecture respects the WTO framework because the model never
                        determines value. It identifies risk. Only a documented human
                        decision, citing a specific WTO article, can trigger an alternative
                        valuation.
                    </p>
                </div>
            </footer>

            {/* ── DETAIL PANEL OVERLAY ── */}
            {activeNodeData && (
                <DetailPanel node={activeNodeData} onClose={handleClose} />
            )}
        </div>
    );
}
