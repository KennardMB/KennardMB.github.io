# Project Media Organization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nest published media under `public/media/<project>/`, rewrite live content paths, and teach admin upload an optional project slug.

**Architecture:** Keep `porto_content/` as masters. Move optimized copies into per-project folders with short filenames. A small `mediaSlug(contentId)` helper maps content ids → folder slugs (`woohoo-land` → `woohoo`). Upload API writes to `public/media/<project>/` or `_shared/`.

**Tech Stack:** Next.js 16 App Router, Node `fs/promises`, sharp, TypeScript, JSON content store. No unit-test runner — verify with shell path checks and `npx tsc --noEmit`.

**Spec:** `docs/superpowers/specs/2026-12-02-project-media-organization-design.md`

## Global Constraints

- Media folder slugs: `fira`, `robbin`, `space-opurrator`, `woohoo` (not `woohoo-land`).
- Unknown content ids that match `^[a-z0-9]+(?:-[a-z0-9]+)*$` may be used as the slug as-is.
- Missing/invalid `project` → write to `public/media/_shared/`.
- Do not modify `porto_content/`.
- Do not migrate `content/versions/*`.
- Do not re-encode assets.
- Commit only files belonging to the current task (do not bundle unrelated dirty worktree files).

## File Structure

| File | Responsibility |
|---|---|
| `lib/admin/media-slug.ts` | Content id → media folder slug (+ slug validation) |
| `app/api/admin/upload/route.ts` | Write under `media/<project>/` or `media/_shared/` |
| `lib/admin/client.ts` | Optional `project` on `upload()` |
| `components/admin/controls.tsx` | `UploadButton` accepts optional `project` |
| `components/admin/editors.tsx` | Pass media slug into every project-scoped upload |
| `content/site.json` | Nested `/media/<project>/...` paths |
| `public/media/<project>/*` | Moved published assets |
| `README.md`, `docs/admin-roadmap.md` | Note nested layout |
| Delete: `public/fira/`, `public/robbin/` | Legacy / empty |

---

### Task 1: Media slug helper

**Files:**
- Create: `lib/admin/media-slug.ts`

**Interfaces:**
- Produces: `MEDIA_SLUG_RE`, `isMediaSlug(value: string): boolean`, `mediaSlug(contentId: string): string | undefined`

- [ ] **Step 1: Create the helper**

```ts
/** Folder segment under public/media/. */
export const MEDIA_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Content id → published media folder. Only special-case woohoo-land. */
const OVERRIDES: Record<string, string> = {
  "woohoo-land": "woohoo",
};

export function isMediaSlug(value: string): boolean {
  return MEDIA_SLUG_RE.test(value);
}

/** Returns a media folder slug for a tree node id, or undefined if none. */
export function mediaSlug(contentId: string): string | undefined {
  const mapped = OVERRIDES[contentId] ?? contentId;
  return isMediaSlug(mapped) ? mapped : undefined;
}
```

- [ ] **Step 2: Sanity-check in node**

Run:

```bash
node --input-type=module -e "
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
// quick assert via ts transpile not available — use grep instead
"
```

Instead verify with:

```bash
npx tsc --noEmit --pretty false 2>&1 | head -40
```

Expected: either clean, or only pre-existing errors unrelated to this new file (file is plain TS with no imports).

- [ ] **Step 3: Commit**

```bash
git add lib/admin/media-slug.ts
git commit -m "$(cat <<'EOF'
Add media folder slug helper for project uploads.

EOF
)"
```

---

### Task 2: Upload API writes into project folders

**Files:**
- Modify: `app/api/admin/upload/route.ts`

**Interfaces:**
- Consumes: `isMediaSlug` from `@/lib/admin/media-slug`
- Produces: uploaded files at `public/media/<project| _shared>/<id>.<ext>`; JSON `src` like `/media/fira/demo-abc123.webp`

- [ ] **Step 1: Update the route**

Replace the flat `MEDIA_DIR` write pattern with:

```ts
import { isMediaSlug } from "@/lib/admin/media-slug";

const MEDIA_ROOT = path.join(process.cwd(), "public", "media");

function projectDir(raw: FormDataEntryValue | null): { dir: string; urlPrefix: string } {
  const project = typeof raw === "string" && isMediaSlug(raw) ? raw : "_shared";
  return {
    dir: path.join(MEDIA_ROOT, project),
    urlPrefix: `/media/${project}`,
  };
}
```

In `POST`:

```ts
const { dir, urlPrefix } = projectDir(form.get("project"));
const id = `${safeBase(file.name)}-${randomBytes(3).toString("hex")}`;
await mkdir(dir, { recursive: true });
// every writeFile: path.join(dir, `${id}.webp` | `${id}.pdf` | `${id}.${ext}`)
// every returned src: `${urlPrefix}/${id}.webp` etc.
```

Remove the old `MEDIA_DIR` constant and any `path.join(MEDIA_DIR, ...)`.

Keep existing sharp/pdf/video validation unchanged.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit --pretty false 2>&1 | head -50`  
Expected: no new errors in `app/api/admin/upload/route.ts`.

- [ ] **Step 3: Commit**

```bash
git add app/api/admin/upload/route.ts
git commit -m "$(cat <<'EOF'
Write admin uploads into per-project media folders.

EOF
)"
```

---

### Task 3: Client + UploadButton pass `project`

**Files:**
- Modify: `lib/admin/client.ts`
- Modify: `components/admin/controls.tsx` (UploadButton only)

**Interfaces:**
- Consumes: unchanged `UploadPurpose` / `UploadResult`
- Produces: `upload(file, purpose, project?: string)`; `UploadButton` prop `project?: string`

- [ ] **Step 1: Update `upload` in client.ts**

```ts
export async function upload(
  file: File,
  purpose: UploadPurpose,
  project?: string,
): Promise<UploadResult> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(
      `“${file.name}” is ${(file.size / 1024 / 1024).toFixed(1)} MB. Files must be 25 MB or smaller — compress it, or add a video as a YouTube/Vimeo link instead.`,
    );
  }
  const form = new FormData();
  form.set("file", file);
  form.set("purpose", purpose);
  if (project) form.set("project", project);
  return call<UploadResult>("/api/admin/upload", { method: "POST", body: form });
}
```

- [ ] **Step 2: Update `UploadButton` in controls.tsx**

Add optional `project?: string` to props; call `upload(file, purpose, project)`.

- [ ] **Step 3: Commit**

```bash
git add lib/admin/client.ts components/admin/controls.tsx
git commit -m "$(cat <<'EOF'
Pass optional project slug through admin upload client.

EOF
)"
```

---

### Task 4: Thread media slug through editors

**Files:**
- Modify: `components/admin/editors.tsx`

**Interfaces:**
- Consumes: `mediaSlug` from `@/lib/admin/media-slug`
- Produces: every project-scoped `UploadButton` receives `project={mediaSlug(node.id)}` (or equivalent); Profile CV upload omits `project`

- [ ] **Step 1: Import helper**

```ts
import { mediaSlug } from "@/lib/admin/media-slug";
```

- [ ] **Step 2: Pass project from ItemEditor**

In `ItemEditor`:

```ts
const project = mediaSlug(node.id);
```

- Icon `UploadButton`: `project={project}`
- `PanelEditor`: add prop `project?: string` and pass `project={project}`

- [ ] **Step 3: Plumb through PanelEditor subtree**

Add optional `project?: string` to:

- `PanelEditor`
- `StoryEditor` / `HeroEditor` / `BlocksEditor` (if they own uploads)
- `MediaEditor`
- `BackgroundEditor`

Every `UploadButton` in those editors gets `project={project}` except none in `ProfileEditor` (CV → `_shared`).

Exact call sites today (all need `project` when editing a tree node):

- Panel artwork (~line 143)
- Hero media (~279)
- Block image (~408)
- Media gallery (~656)
- Background image (~762)
- Item icon (~888)
- Profile PDF (~1027) — leave without `project`

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit --pretty false 2>&1 | head -50`  
Expected: no errors in `components/admin/editors.tsx`.

- [ ] **Step 5: Commit**

```bash
git add components/admin/editors.tsx
git commit -m "$(cat <<'EOF'
Scope admin media uploads to the edited project folder.

EOF
)"
```

---

### Task 5: Move published files + rewrite site.json + cleanup

**Files:**
- Move: `public/media/*` → `public/media/<project>/...` per spec map
- Modify: `content/site.json` (all `/media/...` paths)
- Delete: `public/fira/`, `public/robbin/`
- Modify: `README.md`, `docs/admin-roadmap.md` (light wording)

**Interfaces:**
- Produces: every live `/media/...` URL in `site.json` resolves on disk

- [ ] **Step 1: Create folders and move files**

```bash
mkdir -p public/media/fira public/media/robbin public/media/space-opurrator public/media/woohoo public/media/_shared

mv public/media/fira-demo.mp4 public/media/fira/demo.mp4
mv public/media/fira-gameplay.webp public/media/fira/gameplay.webp
mv public/media/fira-armadillo.webp public/media/fira/armadillo.webp
mv public/media/fira-logo.webp public/media/fira/logo.webp
mv public/media/robbin-icon.webp public/media/robbin/icon.webp
mv public/media/space-opurrator-demo.mp4 public/media/space-opurrator/demo.mp4
mv public/media/space-opurrator-splash.webp public/media/space-opurrator/splash.webp
mv public/media/space-opurrator-game-over.webp public/media/space-opurrator/game-over.webp
mv public/media/space-opurrator-icon.webp public/media/space-opurrator/icon.webp
mv public/media/woohoo-demo.mp4 public/media/woohoo/demo.mp4
mv public/media/woohoo-midway.webp public/media/woohoo/midway.webp
mv public/media/woohoo-frame.webp public/media/woohoo/frame.webp
mv public/media/woohoo-icon.webp public/media/woohoo/icon.webp
```

- [ ] **Step 2: Delete legacy folders**

```bash
rm -rf public/fira public/robbin
```

- [ ] **Step 3: Rewrite paths in `content/site.json`**

Replace exactly:

| Old | New |
|---|---|
| `/media/robbin-icon.webp` | `/media/robbin/icon.webp` |
| `/media/fira-demo.mp4` | `/media/fira/demo.mp4` |
| `/media/fira-gameplay.webp` | `/media/fira/gameplay.webp` |
| `/media/fira-armadillo.webp` | `/media/fira/armadillo.webp` |
| `/media/fira-logo.webp` | `/media/fira/logo.webp` |
| `/media/space-opurrator-demo.mp4` | `/media/space-opurrator/demo.mp4` |
| `/media/space-opurrator-splash.webp` | `/media/space-opurrator/splash.webp` |
| `/media/space-opurrator-game-over.webp` | `/media/space-opurrator/game-over.webp` |
| `/media/space-opurrator-icon.webp` | `/media/space-opurrator/icon.webp` |
| `/media/woohoo-demo.mp4` | `/media/woohoo/demo.mp4` |
| `/media/woohoo-midway.webp` | `/media/woohoo/midway.webp` |
| `/media/woohoo-frame.webp` | `/media/woohoo/frame.webp` |
| `/media/woohoo-icon.webp` | `/media/woohoo/icon.webp` |

Use search-replace (or a small node one-liner). Do not touch `content/versions/`.

- [ ] **Step 4: Verify every site.json media path exists**

```bash
node -e '
const fs = require("fs");
const site = JSON.parse(fs.readFileSync("content/site.json","utf8"));
const paths = [...JSON.stringify(site).matchAll(/"(\/media\/[^"]+)"/g)].map(m => m[1]);
const missing = [...new Set(paths)].filter(p => !fs.existsSync("public" + p));
console.log("paths", [...new Set(paths)].length);
if (missing.length) { console.error("MISSING", missing); process.exit(1); }
console.log("ok");
'
```

Expected: `ok`

- [ ] **Step 5: Update docs wording**

In `docs/admin-roadmap.md`, change:

```
public/media/               uploaded images (WebP), videos, CV PDFs
```

to:

```
public/media/<project>/     uploaded images (WebP), videos (per project; _shared for site-wide)
```

In `README.md`, leave the `git add content public/media` line (still correct); no other change required unless a sentence claims a flat layout.

- [ ] **Step 6: Commit**

```bash
git add content/site.json public/media public/fira public/robbin README.md docs/admin-roadmap.md
git commit -m "$(cat <<'EOF'
Nest published media by project and update live paths.

EOF
)"
```

---

### Task 6: Final verification

**Files:** none (verify only)

- [ ] **Step 1: Confirm tree**

```bash
find public/media -type f | sort
```

Expected: only files under `fira/`, `robbin/`, `space-opurrator/`, `woohoo/` (and empty `_shared/` ok).

- [ ] **Step 2: Confirm no flat leftovers / no live refs to old paths**

```bash
ls public/media/*.* 2>/dev/null || echo "no flat files"
test ! -d public/fira && test ! -d public/robbin && echo "legacy gone"
rg -n '/media/(fira-|woohoo-|robbin-|space-opurrator-)' content/site.json || echo "no old prefixes"
```

Expected: no flat files; legacy gone; no old prefixes in live site.json.

- [ ] **Step 3: Typecheck once more**

Run: `npx tsc --noEmit --pretty false 2>&1 | head -50`  
Expected: clean or only pre-existing unrelated issues.

---

## Spec coverage checklist

| Spec requirement | Task |
|---|---|
| Nest `public/media/<project>/` + strip prefixes | Task 5 |
| Rewrite live `site.json` | Task 5 |
| Leave `porto_content/` alone | Global constraint |
| Leave `content/versions/*` alone | Global constraint |
| Delete `public/fira/` + empty `public/robbin/` | Task 5 |
| Upload API `project` → folder / else `_shared` | Task 2 |
| Client + UploadButton pass project | Task 3 |
| Editors thread media slug (`woohoo-land` → `woohoo`) | Tasks 1 + 4 |
| Light docs | Task 5 |
| Verification | Tasks 5–6 |
