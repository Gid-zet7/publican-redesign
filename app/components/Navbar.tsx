"use client";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";

export default function Navbar() {
    const { data: session } = useSession();
    const pathname = usePathname();
    if (!session) return null;

    const role = (session.user as any)?.role;
    const isReviewer = role === "REVIEWER";

    const links = isReviewer
        ? [{ href: "/reviewer/queue", label: "Review Queue" }]
        : [
            { href: "/dashboard", label: "Dashboard" },
            { href: "/declarations/new", label: "New Declaration" },
        ];

    return (
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-14">
                    <div className="flex items-center gap-8">
                        <Link href={isReviewer ? "/reviewer/queue" : "/dashboard"} className="font-bold text-lg text-gray-900">
                            Publican<span className="text-blue-600">AI</span>
                        </Link>
                        <div className="flex items-center gap-1">
                            {links.map((l) => (
                                <Link
                                    key={l.href}
                                    href={l.href}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${pathname === l.href
                                            ? "bg-blue-50 text-blue-700"
                                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                                        }`}
                                >
                                    {l.label}
                                </Link>
                            ))}
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-xs font-medium text-gray-500">
                            {session.user?.name}
                            <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${isReviewer ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
                                }`}>
                                {role}
                            </span>
                        </span>
                        <button
                            onClick={() => signOut({ callbackUrl: "/login" })}
                            className="text-sm text-gray-500 hover:text-red-600 transition-colors"
                        >
                            Sign out
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
}
