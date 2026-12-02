import type { Metadata } from "next";
import { FinderApp } from "@/components/finder/FinderApp";
import { readPublished } from "@/lib/content/store";

export function generateMetadata(): Metadata {
  const { profile } = readPublished();
  return { title: profile.tagline ? `${profile.name} — ${profile.tagline}` : profile.name };
}

export default function HomePage() {
  return <FinderApp content={readPublished()} />;
}
