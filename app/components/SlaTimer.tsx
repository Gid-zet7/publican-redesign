"use client";
import { useState, useEffect } from "react";

export default function SlaTimer({ deadline }: { deadline: string }) {
    const [remaining, setRemaining] = useState("");
    const [urgency, setUrgency] = useState<"green" | "amber" | "red">("green");

    useEffect(() => {
        function tick() {
            const diff = new Date(deadline).getTime() - Date.now();
            if (diff <= 0) {
                setRemaining("EXPIRED");
                setUrgency("red");
                return;
            }
            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            setRemaining(`${h}h ${m}m ${s}s`);
            if (h < 6) setUrgency("red");
            else if (h < 24) setUrgency("amber");
            else setUrgency("green");
        }
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [deadline]);

    const colors = {
        green: "bg-emerald-100 text-emerald-800",
        amber: "bg-amber-100 text-amber-800",
        red: "bg-red-100 text-red-800",
    };

    return (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${colors[urgency]}`}>
            ⏱ {remaining}
        </span>
    );
}
