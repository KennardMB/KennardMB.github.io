# Why this site exists

Kennard Mahib Bariumanto (“Kean”). Personal portfolio — one site, one thesis, three audiences.

## What it’s for

This is not a marketing page and not three different identities. It is a **personal brand** that has to work, in this order, for:

1. **Hiring managers and builders** deciding if he can actually ship (Cara, Robbin, Povvy, Fira’s Pursuit).
2. **Scholarship committees** scanning for trajectory, writing, and proof (IELTS 8.5, IISMA, ITS, Apple Developer Academy).
3. **Freelance clients** who need to know he can scope and deliver a web or iOS thing.

**Thesis:** PM who codes. He used to write the PRD. Now he ships the build.

Jakarta-born, based in Kuta, Bali. Apple Developer Academy Bali (Mar 2026–present). Primary action is email (`kennard.mahib@gmail.com`). Secondary is LinkedIn and a CV. Phone number stays off the public site.

Voice: direct, warm, peer-to-peer. Technical is fine. No “crafting digital experiences,” no “passionate about,” no dummy Latin.

## Design objective

Treat the portfolio like a **macOS Finder window**, not a website pretending to be a Mac.

The point is recognition and browsing. You open a folder. You expand projects. You click a file and a preview pane tells you what it is. That is how Kean actually works — product, games, operations — so the site should feel like opening his machine, not like opening a template.

**What it should feel like:** dark-mode Finder on a dim MacBook. Quiet desk, real folder icon, thin gray tree lines, SF system type. Memorable because it is specific. Not apple.com. Not a Dribbble OS kit. Not a fake desktop with a dock, wallpaper, or menu bar.

**Locked constraints**

- Dark only. No light-mode toggle.
- San Francisco via the system stack (`-apple-system`, `BlinkMacSystemFont`). Do not self-host SF Pro.
- One accent: macOS dark `systemBlue` (`#0A84FF`) for focus, not for decoration.
- Desk `#2C2C2E`, preview pane `#1E1E1E`. Not OLED black as the whole page.
- Real macOS folder glyph (the `.icns` in `public/`), not a hand-drawn SVG stand-in.

## What it’s supposed to look like

Visual source of truth: the comps in `mockups/`.

1. **Onboard.** Full-desk. One giant folder, centered. Name underneath: *Kennard Mahib*. Nothing else.
2. **Click the folder.** It flips (GSAP Flip) from center to top-left. Subtitle appears: *— Product, Games, Operations*. The tree and preview fade in.
3. **Tree.** Child folders hang off a trunk that starts at the bottom-center of the root folder. Elbows are **rounded L-joins**, not sharp 90° ticks. Last child stops the trunk. Nested folders (Projects → Fira’s Pursuit → files) use the same join.
4. **Expand.** A folder with children unfolds — height clip + staggered rows — instead of snapping open.
5. **Preview.** Right column. Selected item’s icon or artwork, name, meta, then “Information.” Empty until something is selected.

**Tree IA (current)**

- Projects → Cara, Robbin, Povvy, Fira’s Pursuit (Overview / Role / Try the game!)
- About Me
- Background
- Achievements & Certifications

## What this is not

The first written brief (`docs/2026-09-05-portfolio-site-brief.md`) specified a **macOS window chrome** site: traffic lights, toolbar, sidebar, conventional About / Work / Contact pages. That direction was dropped. The shipped interaction is the Finder canvas in the mockups. Use the old brief for tokens, voice, and copy facts — not for layout.

Do not add a dock, desktop wallpaper, Apple menu, light mode, Inter/Geist as the UI font, or a purple/black “AI portfolio” palette.

## How to run it

```bash
cd "/Users/kean/Desktop/Personal Projects/2026-09-06 Portofolio"
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).
