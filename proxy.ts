import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * An optimistic gate, and nothing more.
 *
 * This only checks that a session cookie is *present*, so a signed-out visitor
 * is redirected without a flash of the admin shell. It does NOT verify the
 * cookie: Next's own docs warn that Proxy "should not be used as a full session
 * management or authorization solution", and that a matcher change can silently
 * remove coverage. The real check is `requireAdmin()` inside every admin page
 * and every Server Action.
 */
const SESSION_COOKIE = "splash_admin_session";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The sign-in screen and its verify route must stay reachable.
  if (pathname.startsWith("/admin/login")) return NextResponse.next();

  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Scoped to /admin so static assets never pass through here.
  matcher: ["/admin", "/admin/:path*"],
};
