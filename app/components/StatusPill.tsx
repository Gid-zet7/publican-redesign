const STATUS_STYLES: Record<string, string> = {
    PENDING: "bg-gray-100 text-gray-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    UNDER_REVIEW: "bg-amber-100 text-amber-800",
    APPEALED: "bg-blue-100 text-blue-800",
    SEIZED: "bg-red-100 text-red-800",
};

export default function StatusPill({ status }: { status: string }) {
    const label = status.replace(/_/g, " ");
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES[status] || "bg-gray-100 text-gray-800"}`}>
            {label}
        </span>
    );
}
