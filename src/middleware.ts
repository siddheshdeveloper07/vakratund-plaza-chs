import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

function hasAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value.length > 0);
}

/**
 * Reads `expires_at` (unix seconds) from @supabase/ssr auth cookies (single or chunked,
 * plain JSON or `base64-` prefixed base64url). Returns null if absent or unparseable.
 */
function readCookieTokenExpiry(request: NextRequest): number | null {
  try {
    const authCookies = request.cookies
      .getAll()
      .filter((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
    if (authCookies.length === 0) return null;

    // Group chunked cookies (e.g. sb-ref-auth-token.0, .1) and pick the base key
    const baseKey = authCookies[0].name.replace(/\.\d+$/, "");
    const matching = authCookies
      .filter((c) => c.name === baseKey || c.name.startsWith(`${baseKey}.`))
      .sort((a, b) => {
        const idxA = Number(a.name.match(/\.(\d+)$/)?.[1] ?? -1);
        const idxB = Number(b.name.match(/\.(\d+)$/)?.[1] ?? -1);
        return idxA - idxB;
      });

    let raw = matching.map((c) => c.value).join("");
    if (!raw) return null;

    if (raw.startsWith("base64-")) {
      const b64 = raw.slice(7).replace(/-/g, "+").replace(/_/g, "/");
      const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      raw = atob(padded);
    }

    const parsed = JSON.parse(raw) as { expires_at?: unknown };
    return typeof parsed.expires_at === "number" ? parsed.expires_at : null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const { pathname } = request.nextUrl;

  // Skip middleware check if Supabase is not configured yet (allows local Excel verification mode)
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  const isPublicRoute =
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico";

  const hasCookie = hasAuthCookie(request);

  // Fast path 1: No Supabase auth cookie at all — avoid a remote network round-trip.
  if (!hasCookie) {
    if (isPublicRoute) {
      return NextResponse.next();
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Fast path 2: Background prefetches & soft RSC navigations between dashboard tabs
  // when a valid unexpired session cookie is present. Full document loads, /login,
  // API routes, and expiring tokens still perform full server-verified getUser().
  const isApiRoute = pathname.startsWith("/api/");
  const isPrefetch = request.headers.get("next-router-prefetch") === "1";
  const isRscNav = request.headers.get("rsc") === "1";
  if (!isApiRoute && !pathname.startsWith("/login") && (isPrefetch || isRscNav)) {
    const expiresAt = readCookieTokenExpiry(request);
    const nowSec = Math.floor(Date.now() / 1000);
    if (expiresAt !== null && expiresAt - nowSec > 60) {
      return NextResponse.next();
    }
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isPublicRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname.startsWith("/login")) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    return NextResponse.redirect(homeUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm)$).*)",
  ],
};
