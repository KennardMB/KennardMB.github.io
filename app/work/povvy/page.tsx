import type { Metadata } from "next";
import { CaseSection, Chip, PageHeader, PlaceholderShot } from "@/components/ui";

export const metadata: Metadata = {
  title: "Povvy",
};

export default function PovvyPage() {
  return (
    <article className="page">
      <PageHeader
        eyebrow="Web · povvy.id"
        title="Povvy"
        dek="Memories, kept warm. Guests leave video messages at a celebration via QR. The family gets a keepsake."
      />
      <div className="stack">
        <Chip>Next.js</Chip>
        <Chip>Cloudflare Pages</Chip>
        <Chip>Workers + R2</Chip>
        <Chip>Turnstile</Chip>
      </div>

      <PlaceholderShot label="Povvy · Landing" variant="wide" />

      <CaseSection title="What shipped">
        <ul>
          <li>
            One guest-recording app, deployed per event via config — not forked
          </li>
          <li>Landing at povvy.id (Next.js static export → Cloudflare Pages)</li>
          <li>Upload Worker to R2 with rate limit + Turnstile</li>
          <li>
            Guest flow: record → review → upload → success. An event is a content
            file + theme + VITE_EVENT_ID
          </li>
        </ul>
      </CaseSection>

      <CaseSection title="The decision">
        <p>
          Events are content + theme + an env var, so a wedding does not mean a
          new codebase.
        </p>
      </CaseSection>

      <CaseSection title="Brand note">
        <p>
          Povvy itself is illustrated stationery — paper #F8F3E9, ink #2B2823,
          sealing-wax #C2352B. That palette belongs to the product, not this
          site.
        </p>
      </CaseSection>

      <CaseSection title="Status">
        <p>
          Open: redraw hero doodles to the final logo hand, finish the Povvy Hand
          glyph set, wire email capture to a Pages Function + D1. No customer
          counts to report.
        </p>
      </CaseSection>
    </article>
  );
}
