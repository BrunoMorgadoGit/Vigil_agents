import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/session";

const COOKIE_NAME = "vigil_session";

const PROTECTED_ROUTES = ["/dashboard", "/leads"];

const PROTECTED_API_PREFIXES = [
  "/api/leads",
  "/api/enrich",
  "/api/agent",
  "/api/funnel",
  "/api/meetings",
  "/api/interactions"
];

const PUBLIC_ROUTES = ["/", "/login", "/api/auth/login", "/api/auth/logout"];

function isProtectedPage(pathname: string): boolean {
  return PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function isProtectedApi(pathname: string): boolean {
  return PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    isPublicRoute(pathname) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.endsWith(".css") ||
    pathname.endsWith(".js") ||
    pathname.endsWith(".ico")
  ) {
    return NextResponse.next();
  }

  if (isProtectedPage(pathname) || isProtectedApi(pathname)) {
    // Cadastro público é a única exceção de escrita não autenticada
    if (pathname === "/api/leads" && request.method === "POST") {
      return NextResponse.next();
    }
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {
      if (isProtectedApi(pathname)) {
        return NextResponse.json(
          { success: false, message: "Acesso não autorizado.", errorCode: "UNAUTHORIZED" },
          { status: 401 }
        );
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const session = await verifyToken(token);
    if (!session) {
      if (isProtectedApi(pathname)) {
        return NextResponse.json(
          { success: false, message: "Sessão inválida ou expirada.", errorCode: "UNAUTHORIZED" },
          { status: 401 }
        );
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const response = NextResponse.next();
    response.headers.set("x-user-id", session.userId);
    response.headers.set("x-user-role", session.role);
    response.headers.set("x-user-email", session.email);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)"
  ]
};
