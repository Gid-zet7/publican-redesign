const TRACK_STYLES: Record<string, string> = {
    GREEN: "bg-emerald-100 text-emerald-800",
    AMBER: "bg-amber-100 text-amber-800",
    RED: "bg-red-100 text-red-800",
};

export default function TrackBadge({ track }: { track: string }) {
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TRACK_STYLES[track] || "bg-gray-100 text-gray-800"}`}>
            {track}
        </span>
    );
}
