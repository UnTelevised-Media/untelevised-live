import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { validateUserFromRequest } from "@/lib/auth/jwt-validation";
import { NeonAuthService } from "@/lib/auth/neon-auth";

// Define protected routes that require authentication
const protectedRoutes = [
  "/admin",
  "/submit",
  "/api/admin",
  "/api/streams/submit", // Submitting streams requires auth
  "/api/chat/send", // Sending chat messages requires auth
  "/api/user",
  "/api/moderation",
];

// Define admin-only routes
const adminRoutes = ["/admin", "/api/admin"];

// Define public routes that don't require authentication
const publicRoutes = [
  "/",
  "/api/health",
  "/api/video-mode", // Public video mode endpoint for anonymous viewing
  "/api/streams", // Allow viewing streams (but not submitting)
  "/api/chat/messages", // Allow viewing chat messages
  "/api/chat/users", // Allow viewing chat users
  "/api/layouts", // Allow viewing layouts
  "/api/auth/sync-user", // Allow checking auth status
  "/api/auth/login", // Auth endpoints
  "/api/auth/register",
  "/api/auth/logout",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.includes(".") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  // Check if route is public
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  );

  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Check if route requires authentication
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );

  if (isProtectedRoute) {
    // Try JWT validation first
    let user = await validateUserFromRequest(request);

    // If JWT validation fails, try session validation
    if (!user) {
      const sessionToken = request.cookies.get("session-token")?.value;
      if (sessionToken) {
        const sessionData = await NeonAuthService.validateSession(sessionToken);
        if (sessionData) {
          user = {
            id: sessionData.user.id,
            email: sessionData.user.email,
            username: sessionData.user.username,
            role: sessionData.user.role as any,
            permissions: sessionData.user.permissions || [],
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor((Date.now() + 7 * 24 * 60 * 60 * 1000) / 1000),
          };
        }
      }
    }

    if (!user) {
      // Redirect to login for web pages, return 401 for API routes
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: "Authentication required" },
          { status: 401 }
        );
      } else {
        const loginUrl = new URL("/auth/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
    }

    // Check admin routes
    const isAdminRoute = adminRoutes.some((route) =>
      pathname.startsWith(route)
    );

    if (isAdminRoute) {
      // Check if user has admin privileges using role-based access
      const isUserAdmin = user.role === "admin";

      if (!isUserAdmin) {
        // User is not admin, deny access
        if (pathname.startsWith("/api/")) {
          return NextResponse.json(
            { error: "Admin access required" },
            { status: 403 }
          );
        } else {
          const unauthorizedUrl = new URL("/unauthorized", request.url);
          return NextResponse.redirect(unauthorizedUrl);
        }
      }
    }

    // Add user info to headers for use in API routes
    const response = NextResponse.next();
    response.headers.set("x-user-id", user.id);
    response.headers.set("x-user-email", user.email);
    response.headers.set("x-user-role", user.role);
    response.headers.set("x-user-username", user.username);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
