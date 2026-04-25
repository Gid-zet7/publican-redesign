import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(request: NextRequest) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    const { pathname } = request.nextUrl;

    // Public routes
    if (pathname === "/login" || pathname.startsWith("/api/auth")) {
        if (token && pathname === "/login") {
            const dest = token.role === "REVIEWER" ? "/reviewer/queue" : "/dashboard";
            return NextResponse.redirect(new URL(dest, request.url));
        }
        return NextResponse.next();
    }

    // Unauthenticated → login
    if (!token) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // Role routing
    const isReviewerRoute = pathname.startsWith("/reviewer");
    const isImporterRoute =
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/declarations") ||
        pathname.startsWith("/appeals");

    if (isReviewerRoute && token.role !== "REVIEWER") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (isImporterRoute && token.role === "REVIEWER") {
        return NextResponse.redirect(new URL("/reviewer/queue", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/dashboard/:path*",
        "/declarations/:path*",
        "/appeals/:path*",
        "/reviewer/:path*",
        "/login",
    ],
};
