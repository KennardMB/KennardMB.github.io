# Kennard Mahib — portfolio

Finder-style personal site. Dark-mode macOS, one thesis: **PM who codes**.

**Start here:** [OBJECTIVE.md](./OBJECTIVE.md) — what this is for, why it looks like Finder, and what the mockups specify.

**Live:** https://kennardmb.github.io/

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Stop with `Ctrl+C`.

## Editing content

With `npm run dev` running, open [http://localhost:3000/admin](http://localhost:3000/admin). Edits autosave to a draft; **Preview Draft** shows it on the real site; **Publish…** makes it live and adds it to Version History.

Then ship the public site:

```bash
git add content public/media
git commit -m "Publish content"
git push
```

GitHub Actions builds a static export and deploys to Pages. The admin itself is **local only** — not on the live site. Longer plan (optional Cloudflare live admin): [docs/admin-roadmap.md](./docs/admin-roadmap.md).

## What’s in this folder

| Path | What |
|---|---|
| `OBJECTIVE.md` | Intent, audience, design rules |
| `mockups/` | Onboard → tree → preview comps |
| `content/` | Site content (published JSON, version history) — edit via `/admin` |
| `docs/admin-roadmap.md` | Admin decisions and hosting plan |
| `docs/2026-09-05-portfolio-site-brief.md` | Original builder brief (window-chrome direction; historical) |
| `context/` | Project notes (Fira, Robbin, CV) |
| `app/` `components/` `public/` | Next.js 16 app |
| `scripts/build-pages.mjs` | Static export used by GitHub Pages |

## Stack

Next.js 16, React 19, Tailwind v4, GSAP. System San Francisco — do not self-host SF Pro. Hosted on GitHub Pages (`output: "export"`).
