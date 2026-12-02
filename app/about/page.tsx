import type { Metadata } from "next";
import { Chip, PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
};

export default function AboutPage() {
  return (
    <article className="page">
      <PageHeader
        eyebrow="About"
        title="Kennard Mahib Bariumanto"
        dek="People call me Kean. I grew up in Jakarta and live in Kuta, Bali."
      />

      <p className="body">
        I spent about three years as a product manager — internships at Vidio
        and Tiket.com, then Product Associate on Free Fire Indonesia at Garena.
        The through-line was the same: talk to users, write the spec, ship with
        engineering, measure. At Garena that meant Notion ops + bots for asset
        publishing, FGDs and data work on new-user experience, a newbie
        AI-tips bot, and anti-cheat monitoring for the Indonesian community.
      </p>
      <p className="body">
        In March 2026 I joined the Apple Developer Academy in Bali to close the
        loop: I still think in PRDs and acceptance criteria, but the default
        stack is now Swift / SwiftUI / SwiftData, plus React and Godot when the
        problem is web or a game.
      </p>
      <p className="body">
        I’m applying for fully-funded international master’s programs (IELTS 8.5
        in hand). I take freelance work — web, iOS, voiceover, proposals — when
        it’s a clear scope.
      </p>
      <p className="body">
        How I work: concrete output over advice. Technical is fine. Direct, no
        padding. Push back if the idea is weak.
      </p>

      <section className="section">
        <p className="section-label">Education</p>
        <div className="grouped">
          <div className="grouped-row">
            <div className="lead">
              Institut Teknologi Sepuluh Nopember (ITS) — Surabaya. BSc
              Information Systems, GPA 3.83/4.00.
            </div>
            <div className="meta">2019–2024</div>
          </div>
          <div className="grouped-row">
            <div className="lead">
              Monash University — Melbourne. IISMA exchange, GPA 3.50, High
              Distinction.
            </div>
            <div className="meta">Jul–Nov 2022</div>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="section-label">Leadership</p>
        <div className="grouped">
          <div className="grouped-row">
            <div className="lead">
              IISMA Alumni Club — Community Engagement Director. Strategy across
              4500+ alumni; events in 23 cities.
            </div>
            <div className="meta">2023–24</div>
          </div>
          <div className="grouped-row">
            <div className="lead">
              ITS Model United Nations Club — President. 47 staff, 19 programs,
              300+ members.
            </div>
            <div className="meta">2022–23</div>
          </div>
          <div className="grouped-row">
            <div className="lead">
              Yada Youth Indonesia — Vice Director. Three divisions, 75 staff,
              three education programs.
            </div>
            <div className="meta">2021–22</div>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="section-label">Certifications</p>
        <div className="chips" style={{ paddingLeft: 4 }}>
          <Chip>IELTS 8.5</Chip>
          <Chip>Duolingo 145/160</Chip>
          <Chip>AWS Cloud Computing</Chip>
          <Chip>SAP S/4HANA intro</Chip>
        </div>
      </section>
    </article>
  );
}
