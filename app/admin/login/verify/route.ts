import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { isAllowedEmail } from "../../../lib/admins.ts";
import { consumeLoginToken } from "../../../lib/auth.ts";
import { createSession } from "../../../lib/session.ts";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  const back = (reason: string) => {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = `?error=${reason}`;
    return NextResponse.redirect(url);
  };

  if (!token) return back("missing");

  const email = await consumeLoginToken(token);
  if (!email) return back("invalid");

  // Checked again here: the address may have been taken off the allowlist in the
  // minutes between the link being sent and the link being clicked.
  if (!isAllowedEmail(email)) return back("invalid");

  await createSession(email);

  const home = request.nextUrl.clone();
  home.pathname = "/admin";
  home.search = "";
  return NextResponse.redirect(home);
}
