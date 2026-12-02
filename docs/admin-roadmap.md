# Admin: current state and roadmap

The portfolio has a `/admin` page for editing everything on the site. Today it runs **only on your machine** (`npm run dev`). The public site is hosted on **GitHub Pages**. Cloudflare (and live admin) is deferred.

---

## 1. Decisions

| Topic | Decision |
|---|---|
| Where you edit | Locally (`npm run dev` → `/admin`) |
| What's editable | Preview-pane text, media and backgrounds, tree structure, header/profile/CV |
| Admin style | Separate `/admin` page in the style of macOS System Settings |
| Storage | Files in a Git repo (`content/*.json`, `public/media/*`) |
| Publishing | Draft, then Publish, with version history and restore |
| Public hosting | **GitHub Pages** (static export). Admin is not on the live site. |
| Images | Auto-resized (longest edge 2000 px) and converted to WebP; description (alt text) required |
| Videos | Upload MP4/WebM up to **25 MB**, or add a YouTube / Vimeo / Cloudflare Stream link |
| Delete | "Are you sure?" dialog naming what goes; version history can bring it back |

---

## 2. How it works today

```
content/
  site.json                 published content: what visitors see
  draft.json                unpublished edits (exists only while there is a draft; git-ignored)
  versions/<timestamp>.json snapshot written on every publish
public/media/<project>/     uploaded images (WebP), videos (per project; _shared for site-wide)
```

- **Public site.** Built with `npm run build:pages` → static files in `out/`. GitHub Actions deploys `out/` to Pages on every push to `main`.
- **Admin.** Only in local `npm run dev`. Production / Pages builds omit `/admin` and `/api/admin/*`.
- **After you publish locally:** commit `content/` and `public/media/`, push `main`. Pages redeploys in a minute or two.

| Code | Role |
|---|---|
| `lib/content/types.ts` | Content schema (`SiteContent`, `TreeNode`, `Panel`, `MediaItem`, …) |
| `lib/content/helpers.ts` | Tree lookups, link resolution, media background CSS, video-link → embed URL |
| `lib/content/validate.ts` | `assertContent` (shape, runs on every save) and `publishIssues` (checks before going live) |
| `lib/content/store.ts` | **File storage.** The only module that touches disk. |
| `lib/admin/guard.ts` | Admin on only in development (or `ADMIN_ENABLED=true`) |
| `scripts/build-pages.mjs` | Stashes admin/API for the static export, then restores them |
| `.github/workflows/pages.yml` | Build + deploy to GitHub Pages |

**Safety today:** the live site has no admin routes. Write APIs only exist on your machine during `npm run dev`.

---

## 3. Day-to-day edit loop

1. `npm run dev` → open `/admin`
2. Edit, Preview Draft, Publish…
3. `git add content public/media && git commit && git push`
4. Wait for the Pages deploy; the live site updates

**Done when:** a fresh clone runs with `npm ci && npm run dev`, and pushes to `main` update https://kennardmb.github.io/

---

## 4. Deferred: Cloudflare + live admin

Previously planned as Phase 2–3. Still valid if you want to edit from a phone without a laptop:

- Deploy with `@opennextjs/cloudflare` (needs a Node-capable host; pure Pages can't run the admin APIs)
- Cloudflare Access OTP on `/admin*`
- `lib/content/github-store.ts` instead of the filesystem
- Browser-side image resize (Workers can't run `sharp`)

Until then, keep editing locally.

---

## 5. Housekeeping and nice-to-haves

- **Unused media:** files removed from content stay in `public/media/`. Add a "Clean Up Unused Media…" action.
- **Drag to reorder** in the admin sidebar (Move Up/Down and Location already cover it).
- **Diff view** in Version History ("3 items changed").
- **Leftover pages:** `/about` and `/work/*` predate the Finder design, aren't linked, and aren't in the admin. Kept on purpose for now.

## 6. Open questions

- Custom domain later?
- Should Kean also get a clone-and-edit workflow documented, or stay single-editor?
- Keep Git history as the only backup, or also export versions elsewhere?
