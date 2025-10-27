import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

/**
 * Next.js 16 renames middleware to proxy. The API stays the same, so we can reuse Clerk's helper.
 * This file shows how to selectively protect routes and fall back to the default response.
 */
const protectedRoutes = ["/employees", "/calendar"];

export default clerkMiddleware(async (auth, req) => {
  // Only run Clerk protection when the incoming path matches any protected prefix.
  if (protectedRoutes.some((route) => req.nextUrl.pathname.startsWith(route))) {
    await auth.protect();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip static assets and the API auth callback.
    "/((?!_next/static|_next/image|favicon.ico|opengraph-image).*)",
  ],
};
