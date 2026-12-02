import type { Metadata } from "next";
import { CaseSection, Chip, PageHeader, PlaceholderShot } from "@/components/ui";

export const metadata: Metadata = {
  title: "Robbin",
};

export default function RobbinPage() {
  return (
    <article className="page">
      <PageHeader
        eyebrow="iOS game · Apple Developer Academy"
        title="Robbin"
        dek="Real-world archery. Point the phone to aim (ARKit, rear camera). Draw an invisible bowstring in front of your face (Vision, front camera). Survive an escalating horde in your actual room."
      />
      <div className="stack">
        <Chip>ARKit</Chip>
        <Chip>Vision</Chip>
        <Chip>SwiftUI HUD</Chip>
        <Chip>Game Center</Chip>
      </div>
      <p className="footnote" style={{ marginTop: 12 }}>
        Team: aileen, brent, lilo, gusti, kean
      </p>

      <PlaceholderShot label="Robbin · AR view" variant="phone" />

      <CaseSection title="Loop">
        <p>
          Spawn → aim → draw → release → hit/miss → score. Endless survival,
          Subway Surfer / Fruit Ninja pacing, Time Crisis in the DNA.
        </p>
      </CaseSection>

      <CaseSection title="What shipped">
        <ul>
          <li>Gesture state machine: Idle → Draw → Release</li>
          <li>Archer’s Sigil, charge meter, countdown, pause (manual + on background)</li>
          <li>Game Center leaderboards; Wanted Poster share sheet</li>
          <li>TelemetryDeck, haptics, spatial audio</li>
          <li>
            Crow (tempo) and Falcon (punishes slow full draws). Scoring: base ×
            combo, up to ×5
          </li>
        </ul>
      </CaseSection>

      <CaseSection title="The decision">
        <p>
          Draw distance and speed map to power. Snap shots versus full draws is
          a bodily risk/reward, not a button.
        </p>
      </CaseSection>

      <CaseSection title="Status">
        <p>
          GDD still open on reference art and a second arrow type. No download
          numbers to invent.
        </p>
      </CaseSection>
    </article>
  );
}
