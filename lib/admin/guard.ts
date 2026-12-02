import type { NextRequest } from "next/server";

/**
 * The admin only runs where it can write files: `npm run dev` on your machine.
 * GitHub Pages is a static export with no admin routes. Live remote admin
 * (Cloudflare Access + GitHub store) is deferred — see docs/admin-roadmap.md.
 */
export function adminEnabled(): boolean {
  return process.env.NODE_ENV === "development" || process.env.ADMIN_ENABLED === "true";
}

/**
 * Returns an error Response if the request may not use the admin API, otherwise null.
 * Writes must come from this site's own pages: browsers always send Origin and
 * Sec-Fetch-Site, so another website can't post edits to your local dev server.
 */
export function guard(request: NextRequest): Response | null {
  if (!adminEnabled()) return new Response("Not found", { status: 404 });
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("origin");
    const site = request.headers.get("sec-fetch-site");
    if ((origin && origin !== request.nextUrl.origin) || (site && site !== "same-origin")) {
      return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
    }
  }
  return null;
}

export function errorResponse(e: unknown, status = 400): Response {
  const message = e instanceof Error ? e.message : "Something went wrong.";
  return Response.json({ error: message }, { status });
}
