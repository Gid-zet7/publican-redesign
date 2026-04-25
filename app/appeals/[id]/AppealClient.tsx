"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import SlaTimer from "@/app/components/SlaTimer";

export default function AppealClient({
    appealId,
    slaDeadline,
    isPending,
}: {
    appealId: string;
    slaDeadline: string;
    isPending: boolean;
}) {
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState("");
    const router = useRouter();

    const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const formData = new FormData(form);
        if (!formData.get("file")) return;

        setUploading(true);
        setMessage("");
        const res = await fetch(`/api/appeals/${appealId}/upload`, {
            method: "POST",
            body: formData,
        });

        if (res.ok) {
            setMessage("Document uploaded & OCR processed successfully!");
            form.reset();
            router.refresh();
        } else {
            setMessage("Upload failed. Try again.");
        }
        setUploading(false);
    };

    return (
        <div className="space-y-6">
            {/* SLA Timer */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-gray-900">SLA Deadline</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Time remaining for review</p>
                </div>
                <SlaTimer deadline={slaDeadline} />
            </div>

            {/* Upload form */}
            {isPending && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Upload Supporting Evidence</h3>
                    <form onSubmit={handleUpload} className="space-y-3">
                        <input
                            type="file"
                            name="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            required
                        />
                        <button
                            type="submit"
                            disabled={uploading}
                            className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                            {uploading ? "Uploading…" : "Upload & Run OCR"}
                        </button>
                    </form>
                    {message && (
                        <p className={`text-sm mt-3 ${message.includes("success") ? "text-emerald-600" : "text-red-600"}`}>
                            {message}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
