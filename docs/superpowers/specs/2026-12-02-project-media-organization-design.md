# Project media organization

**Date:** 2026-12-02  
**Status:** Approved  
**Goal:** Nest published portfolio media under per-project folders so each project's assets live together, while keeping `porto_content/` as the source-masters dump.

## Context

Today media is split across two trees:

| Location | Role |
|---|---|
| `porto_content/<Project>/` | Source originals (PNG/JPG/MP4/PDF/GIF). Not served by the site. |
| `public/media/` | Live published media — flat kebab filenames (`fira-demo.mp4`, `woohoo-icon.webp`). |
| `public/fira/` | Legacy itch-derived assets; live `site.json` does not reference them. |
| `public/robbin/` | Empty leftover folder. |

Live content (`content/site.json`) and the admin upload route both assume a flat `/media/<file>` layout. Admin upload writes into `public/media/` with a slugified basename + short random suffix.

## Decision

**Approach:** Nest `public/media/` by short project slug; strip the redundant project prefix from filenames; teach admin upload an optional `project` field; keep `porto_content/` as masters.

Rejected alternatives:

- Keep prefixed filenames inside project folders (`fira/fira-demo.mp4`) — redundant.
- Nest existing files but leave upload flat — new uploads undo the organization.

## Target layout

### Published media

```
public/media/
  fira/
    demo.mp4
    gameplay.webp
    armadillo.webp
    logo.webp
  robbin/
    icon.webp
  space-opurrator/
    demo.mp4
    splash.webp
    game-over.webp
    icon.webp
  woohoo/
    demo.mp4
    midway.webp
    frame.webp
    icon.webp
  _shared/          # future non-project uploads (CV media, site-wide)
```

### File move map

| From (`public/media/`) | To |
|---|---|
| `fira-demo.mp4` | `fira/demo.mp4` |
| `fira-gameplay.webp` | `fira/gameplay.webp` |
| `fira-armadillo.webp` | `fira/armadillo.webp` |
| `fira-logo.webp` | `fira/logo.webp` |
| `robbin-icon.webp` | `robbin/icon.webp` |
| `space-opurrator-demo.mp4` | `space-opurrator/demo.mp4` |
| `space-opurrator-splash.webp` | `space-opurrator/splash.webp` |
| `space-opurrator-game-over.webp` | `space-opurrator/game-over.webp` |
| `space-opurrator-icon.webp` | `space-opurrator/icon.webp` |
| `woohoo-demo.mp4` | `woohoo/demo.mp4` |
| `woohoo-midway.webp` | `woohoo/midway.webp` |
| `woohoo-frame.webp` | `woohoo/frame.webp` |
| `woohoo-icon.webp` | `woohoo/icon.webp` |

### Cleanup

- Delete `public/fira/` (legacy; unused by live content).
- Delete empty `public/robbin/`.
- Leave site chrome at `public/` root (`kennard-mahib-cv.pdf`, macOS folder PNGs, Next SVGs).

### Source masters

`porto_content/` stays as the raw masters dump. Do not rename, move, or delete its contents as part of this work. Project folder names there may keep human titles (`Fira's Pursuit`, `WoohooLand`, etc.).

## Content path rewrites

Update live `content/site.json` only:

- `/media/robbin-icon.webp` → `/media/robbin/icon.webp`
- `/media/fira-*` → `/media/fira/...`
- `/media/space-opurrator-*` → `/media/space-opurrator/...`
- `/media/woohoo-*` → `/media/woohoo/...`

**Leave alone:** `content/versions/*.json` historical snapshots. Restoring an old version later may require re-upload or a one-off migrate.

Light doc wording updates where README / admin roadmap claim a flat `public/media/*` layout.

## Admin upload

### API (`app/api/admin/upload/route.ts`)

- Accept optional form field `project`.
- Validate slug: `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- Write to `public/media/<project>/` when set; otherwise `public/media/_shared/`.
- Return nested `src` (e.g. `/media/fira/demo-a1b2c3.webp`). Filenames still get a short random suffix for uniqueness.
- PDFs follow the same folder rule.

### Client

- `upload(file, purpose, project?)` in `lib/admin/client.ts` passes `project` in FormData.
- Editors that edit a known project pass that project's **media slug** (see table below).
- Site-wide uploads with no project context omit `project` → `_shared`.

### Canonical media slugs

Media folder slugs follow the existing filename prefixes, not always the content `id`:

| Content `id` | Media folder slug |
|---|---|
| `fira` | `fira` |
| `robbin` | `robbin` |
| `space-opurrator` | `space-opurrator` |
| `woohoo-land` | `woohoo` |

When threading `project` from an editor, map known content ids through this table (or a small helper). Unknown / new project ids may use the content id as the slug if it already matches `^[a-z0-9]+(?:-[a-z0-9]+)*$`.

## Scope

### In scope

- Move + rename files under `public/media/<project>/`
- Rewrite live `content/site.json` paths
- Update admin upload route + client for `project`
- Thread `project` from editors that already know which project they are editing
- Delete `public/fira/` and empty `public/robbin/`
- Light docs note that published media is nested by project

### Out of scope

- Changing `porto_content/` layout or filenames
- Migrating `content/versions/*`
- Re-encoding / re-optimizing assets
- Media cleanup / unused-file tooling

## Verification

- Every `site.json` `/media/...` path resolves to an existing file on disk.
- Admin upload of an image into a project item lands under that project folder and returns the nested `src`.
- Dev/preview still shows icons, screenshots, and videos for Fira, Woohoo, Space Opurrator, and Robbin.
