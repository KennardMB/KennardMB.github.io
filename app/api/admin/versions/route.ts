import type { NextRequest } from "next/server";
import { guard } from "@/lib/admin/guard";
import { ensureInitialVersion, listVersions } from "@/lib/content/store";

export async function GET(request: NextRequest) {
  const blocked = guard(request);
  if (blocked) return blocked;
  await ensureInitialVersion();
  return Response.json({ versions: await listVersions() });
}
