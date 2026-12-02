import type { NextRequest } from "next/server";
import { errorResponse, guard } from "@/lib/admin/guard";
import { listVersions, publish, readDraft } from "@/lib/content/store";
import { publishIssues } from "@/lib/content/validate";

export async function POST(request: NextRequest) {
  const blocked = guard(request);
  if (blocked) return blocked;
  try {
    const { note } = (await request.json().catch(() => ({}))) as { note?: unknown };
    const draft = await readDraft();
    if (!draft) throw new Error("There are no unpublished changes.");
    const issues = publishIssues(draft);
    if (issues.length) return Response.json({ error: "Fix these first.", issues }, { status: 422 });
    const version = await publish(typeof note === "string" ? note : "");
    return Response.json({ version, versions: await listVersions() });
  } catch (e) {
    return errorResponse(e);
  }
}
