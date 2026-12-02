import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FinderApp } from "@/components/finder/FinderApp";
import { formatDate } from "@/lib/admin/client";
import { adminEnabled } from "@/lib/admin/guard";
import { readVersion, readWorking } from "@/lib/content/store";
import "../admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

/** The real site rendered from the draft (or ?version=<id>), with a banner. */
export default async function PreviewPage({ searchParams }: PageProps<"/admin/preview">) {
  if (!adminEnabled()) notFound();
  const { version } = await searchParams;

  let content;
  let label: string;
  if (typeof version === "string") {
    const v = await readVersion(version);
    if (!v) notFound();
    content = v.content;
    label = `Version from ${formatDate(v.publishedAt)}`;
  } else {
    const working = await readWorking();
    content = working.content;
    label = working.hasDraft ? "Draft preview · Not published" : "No draft · Showing the live site";
  }

  return (
    <>
      <p className="adm-preview-banner" role="status">
        {label}
        <a href="/admin">Back to Admin</a>
      </p>
      <FinderApp content={content} />
    </>
  );
}
