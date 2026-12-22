import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "development-only-secret-change-me"
);

// Requests that never need an auth check
const STATIC_EXEMPT = [
  "/api/",
  "/_next/",
  "/favicon.ico",
  "/manifest.webmanifest",
  "/sw.js",
  "/icons/",
  "/screenshots/",
  "/offline.html",
  "/gate-setup/",
];

function roleDashboard(role: unknown) {
  if (role === "RESIDENT") return "/resident";
  if (role === "GUARD") return "/guard";
  return "/admin";
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/" || STATIC_EXEMPT.some((p) => pathname.startsWith(p)))
    return NextResponse.next();

  const token = req.cookies.get("NAF_Base_session")?.value;

  // ── /login ──────────────────────────────────────────────────────────────
  if (pathname === "/login") {
    if (token) {
      try {
        const { payload } = await jwtVerify(token, secret);
        if (payload.type === "gate") {
          return NextResponse.redirect(new URL("/guard", req.url));
        }
        const dest =
          payload.mcp === true
            ? "/change-password"
            : roleDashboard(payload.role);
        return NextResponse.redirect(new URL(dest, req.url));
      } catch {
        /* expired token — let them log in again */
      }
    }
    return NextResponse.next();
  }

  // ── /change-password ────────────────────────────────────────────────────
  if (pathname === "/change-password") {
    if (!token) return NextResponse.redirect(new URL("/login", req.url));
    try {
      const { payload } = await jwtVerify(token, secret);
      if (!payload.mcp) {
        return NextResponse.redirect(
          new URL(roleDashboard(payload.role), req.url)
        );
      }
    } catch {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.next();
  }

  // ── All other protected routes ───────────────────────────────────────────
  if (!token) {
    const redirect = encodeURIComponent(pathname + req.nextUrl.search);
    return NextResponse.redirect(
      new URL(`/login?redirect=${redirect}`, req.url)
    );
  }

  try {
    const { payload } = await jwtVerify(token, secret);
    // Gate sessions don't have mcp flag — don't redirect them to change-password
    if (payload.type !== "gate" && payload.mcp === true) {
      return NextResponse.redirect(new URL("/change-password", req.url));
    }
  } catch {
    const redirect = encodeURIComponent(pathname + req.nextUrl.search);
    return NextResponse.redirect(
      new URL(`/login?redirect=${redirect}`, req.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
