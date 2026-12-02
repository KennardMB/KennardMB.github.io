import type { NextRequest } from "next/server";
import { errorResponse, guard } from "@/lib/admin/guard";
import { discardDraft, readPublished, readWorking, saveDraft } from "@/lib/content/store";
import { shapeError } from "@/lib/content/validate";

/** The content the admin edits: the draft if there is one, else what's live. */
export async function GET(request: NextRequest) {
  const blocked = guard(request);
  if (blocked) return blocked;
  return Response.json(await readWorking());
}

/** Autosave: replaces the whole draft. */
export async function PUT(request: NextRequest) {
  const blocked = guard(request);
  if (blocked) return blocked;
  try {
    await saveDraft(await request.json());
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(shapeError(e) ? new Error(shapeError(e)!) : e, shapeError(e) ? 422 : 500);
  }
}

/** Discard the draft and go back to what's live. */
export async function DELETE(request: NextRequest) {
  const blocked = guard(request);
  if (blocked) return blocked;
  await discardDraft();
  return Response.json({ content: readPublished(), hasDraft: false });
}
