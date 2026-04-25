"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        const result = await signIn("credentials", { email, password, redirect: false });
        setLoading(false);

        if (result?.error) {
            setError("Invalid email or password");
        } else {
            // Fetch session to determine role
            const res = await fetch("/api/auth/session");
            const session = await res.json();
            router.push(session?.user?.role === "REVIEWER" ? "/reviewer/queue" : "/dashboard");
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
            <div className="w-full max-w-sm">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Publican<span className="text-blue-600">AI</span>
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Ghana Customs Risk-Scoring Platform</p>
                </div>

                <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
                    {error && (
                        <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg">{error}</div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            placeholder="importer@example.com"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                        {loading ? "Signing in…" : "Sign in"}
                    </button>
                </form>

                <div className="mt-6 bg-gray-100 rounded-xl p-4 text-xs text-gray-500 space-y-1">
                    <p className="font-semibold text-gray-600">Demo Credentials</p>
                    <p>Importer: <code className="bg-white px-1 rounded">importer@example.com</code> / <code className="bg-white px-1 rounded">password123</code></p>
                    <p>Reviewer: <code className="bg-white px-1 rounded">reviewer@gra.gov.gh</code> / <code className="bg-white px-1 rounded">password123</code></p>
                </div>
            </div>
        </div>
    );
}
