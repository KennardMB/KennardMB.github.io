import type { Metadata } from "next";
import { CaseSection, Chip, PageHeader, PlaceholderShot } from "@/components/ui";

export const metadata: Metadata = {
  title: "Cara",
};

export default function CaraPage() {
  return (
    <article className="page">
      <PageHeader
        eyebrow="iOS · Apple Developer Academy"
        title="Cara"
        dek="An iOS app for the caregiver, not the patient. Post-stroke home care is a pile of easy-to-get-wrong tasks taught once at discharge. Cara turns that into a daily checklist with plain-language steps and inline safety rules."
      />
      <div className="stack">
        <Chip>SwiftUI</Chip>
        <Chip>SwiftData</Chip>
        <Chip>MVVM</Chip>
        <Chip>iOS 26+</Chip>
        <Chip>Team · CH3-PM-Team4</Chip>
        <Chip>AGPL-3.0</Chip>
      </div>

      <PlaceholderShot label="Cara · Home" variant="phone" />

      <CaseSection title="Problem">
        <p>
          After a stroke discharge, a family member is left with dozens of
          tasks — range-of-motion, swallowing drills, med timing, safe
          transfers, pressure-sore checks, NGT feeding, trach suctioning —
          normally taught once by a hospital team.
        </p>
      </CaseSection>

      <CaseSection title="User">
        <p>
          Spouse or adult child, no clinical background, now doing
          morning / afternoon / night care. Large targets, short sentences, no
          unexplained jargon.
        </p>
      </CaseSection>

      <CaseSection title="What shipped">
        <ul>
          <li>Daily routines with a per-day checklist</li>
          <li>Learn library across 7 clinical categories</li>
          <li>Vitals: BP, HR, SpO₂, temperature</li>
          <li>Daily notes and date navigation</li>
          <li>Seeded real task content so it works on first launch</li>
        </ul>
      </CaseSection>

      <CaseSection title="The decision">
        <p>
          The user is the caregiver. That choice puts safety rules in the step
          itself — “if systolic BP &lt; 100, hold the med and call the nurse” —
          not in a buried PDF.
        </p>
      </CaseSection>

      <CaseSection title="Status">
        <p>
          Academy project. Local persistence, no backend. No App Store ranking
          or user counts to report yet.
        </p>
      </CaseSection>
    </article>
  );
}
