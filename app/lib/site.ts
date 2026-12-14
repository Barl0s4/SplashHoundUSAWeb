import "server-only";

import { headers } from "next/headers";

import { normalizeSiteUrl } from "./siteUrl.ts";

/**
 * The origin to build sign-in links against.
 *
 * In production this must come from SITE_URL. Deriving it from the Host header
 * would let anyone who can reach the server send a real sign-in link pointing at
 * a host they control, so the header is only trusted in development.
 */
export async function siteOrigin(): Promise<string> {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) {
    return normalizeSiteUrl(explicit, process.env.NODE_ENV === "production");
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("SITE_URL must be set in production so sign-in links point at the real site.");
  }

  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  return `http://${host}`;
}
