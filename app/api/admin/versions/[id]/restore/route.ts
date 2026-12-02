import type { NextRequest } from "next/server";
import { errorResponse, guard } from "@/lib/admin/guard";
import { restoreVersion } from "@/lib/content/store";

/** Copies a past version into the draft. Nothing goes live until you publish. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/admin/versions/[id]/restore">) {
  const blocked = guard(request);
  if (blocked) return blocked;
  try {
    const { id } = await ctx.params;
    return Response.json({ content: await restoreVersion(id), hasDraft: true });
  } catch (e) {
    return errorResponse(e, 404);
  }
}
