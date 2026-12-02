/**
 * Static export for GitHub Pages.
 * Moves admin + API routes (and dynamic OG icon) aside so `output: "export"` can succeed.
 * Local `npm run dev` still has the full admin.
 */
import { spawnSync } from "node:child_process";
import { mkdir, rename, rm, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const stashRoot = path.join(root, ".pages-stash");

const moves = [
  ["app/admin", "admin"],
  ["app/api", "api"],
  ["app/icon.tsx", "icon.tsx"],
];

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function stash() {
  await mkdir(stashRoot, { recursive: true });
  for (const [fromRel, toRel] of moves) {
    const from = path.join(root, fromRel);
    const to = path.join(stashRoot, toRel);
    if (await exists(from)) await rename(from, to);
  }
}

async function restore() {
  for (const [fromRel, toRel] of moves) {
    const from = path.join(root, fromRel);
    const to = path.join(stashRoot, toRel);
    if (await exists(to)) {
      await mkdir(path.dirname(from), { recursive: true });
      await rename(to, from);
    }
  }
}

let failed = false;
try {
  await stash();
  // Stale .next/dev types still reference admin/API routes after they are moved.
  await rm(path.join(root, ".next"), { recursive: true, force: true });
  const result = spawnSync("npx", ["next", "build"], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, GITHUB_PAGES: "true" },
    shell: process.platform === "win32",
  });
  if (result.status !== 0) failed = true;
  else {
    await writeFile(path.join(root, "out", ".nojekyll"), "");
    console.log("Wrote out/.nojekyll");
  }
} finally {
  await restore();
}

process.exit(failed ? 1 : 0);
