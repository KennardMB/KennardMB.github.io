import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminApp } from "@/components/admin/AdminApp";
import { adminEnabled } from "@/lib/admin/guard";
import { ensureInitialVersion, listVersions, readWorking } from "@/lib/content/store";
import "./admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!adminEnabled()) notFound();
  await ensureInitialVersion();
  const [{ content, hasDraft }, versions] = await Promise.all([readWorking(), listVersions()]);
  return <AdminApp initialContent={content} initialHasDraft={hasDraft} initialVersions={versions} />;
}
