/**
 * File-backed content store. Server only (uses node:fs).
 *
 *   content/site.json          published content, what visitors see
 *   content/draft.json         unpublished edits; exists only while there is a draft
 *   content/versions/<id>.json  snapshot written on every publish
 *
 * GitHub Pages serves a static export of published content only. Live remote
 * admin (GitHub API store) is deferred — see docs/admin-roadmap.md.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { SiteContent, VersionFile, VersionMeta } from "./types";
import { assertContent } from "./validate";

const DIR = path.join(process.cwd(), "content");
const SITE = path.join(DIR, "site.json");
const DRAFT = path.join(DIR, "draft.json");
const VERSIONS = path.join(DIR, "versions");

const VERSION_ID = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/;

async function writeJsonAtomic(file: string, data: unknown) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  await rename(tmp, file);
}

/** Published content. Sync so pages can call it during static rendering. */
export function readPublished(): SiteContent {
  const data: unknown = JSON.parse(readFileSync(SITE, "utf8"));
  assertContent(data);
  return data;
}

export async function readDraft(): Promise<SiteContent | null> {
  if (!existsSync(DRAFT)) return null;
  const data: unknown = JSON.parse(await readFile(DRAFT, "utf8"));
  assertContent(data);
  return data;
}

/** What the admin edits: the draft if there is one, otherwise the published content. */
export async function readWorking(): Promise<{ content: SiteContent; hasDraft: boolean }> {
  const draft = await readDraft();
  return draft ? { content: draft, hasDraft: true } : { content: readPublished(), hasDraft: false };
}

export async function saveDraft(content: unknown): Promise<void> {
  assertContent(content);
  await writeJsonAtomic(DRAFT, content);
}

export async function discardDraft(): Promise<void> {
  await unlink(DRAFT).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== "ENOENT") throw e;
  });
}

function newVersionId(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

/** Draft becomes the live site; a snapshot goes into version history. */
export async function publish(note: string): Promise<VersionMeta> {
  const draft = await readDraft();
  if (!draft) throw new Error("There are no unpublished changes.");
  const meta: VersionMeta = {
    id: newVersionId(),
    publishedAt: new Date().toISOString(),
    note: note.trim().slice(0, 300),
  };
  await writeJsonAtomic(path.join(VERSIONS, `${meta.id}.json`), { ...meta, content: draft } satisfies VersionFile);
  await writeJsonAtomic(SITE, draft);
  await discardDraft();
  return meta;
}

export async function listVersions(): Promise<VersionMeta[]> {
  if (!existsSync(VERSIONS)) return [];
  const files = (await readdir(VERSIONS)).filter((f) => VERSION_ID.test(f.replace(/\.json$/, "")));
  const metas = await Promise.all(
    files.map(async (f) => {
      const v = JSON.parse(await readFile(path.join(VERSIONS, f), "utf8")) as VersionFile;
      return { id: v.id, publishedAt: v.publishedAt, note: v.note } satisfies VersionMeta;
    }),
  );
  return metas.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function readVersion(id: string): Promise<VersionFile | null> {
  if (!VERSION_ID.test(id)) return null;
  const file = path.join(VERSIONS, `${id}.json`);
  if (!existsSync(file)) return null;
  const v = JSON.parse(await readFile(file, "utf8")) as VersionFile;
  assertContent(v.content);
  return v;
}

/** Copies an old version into the draft. Nothing goes live until you publish. */
export async function restoreVersion(id: string): Promise<SiteContent> {
  const v = await readVersion(id);
  if (!v) throw new Error("That version doesn’t exist.");
  await saveDraft(v.content);
  return v.content;
}

/** Records the current live content as the first version, so there's always one to go back to. */
export async function ensureInitialVersion(): Promise<void> {
  if ((await listVersions()).length) return;
  const meta: VersionMeta = {
    id: newVersionId(),
    publishedAt: new Date().toISOString(),
    note: "Initial content",
  };
  await writeJsonAtomic(path.join(VERSIONS, `${meta.id}.json`), { ...meta, content: readPublished() });
}
