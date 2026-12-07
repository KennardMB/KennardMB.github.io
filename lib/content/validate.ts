import { embedSrc, glyphProblem } from "./helpers";
import type { Panel, SiteContent, TreeNode } from "./types";

/* ---------- Structure: run on every save so bad data never reaches disk ---------- */

class ShapeError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function str(v: unknown, path: string, optional = false): void {
  if (optional && v === undefined) return;
  if (typeof v !== "string") throw new ShapeError(`${path} must be text`);
  if (v.length > 5000) throw new ShapeError(`${path} is too long`);
}

function arr(v: unknown, path: string): unknown[] {
  if (!Array.isArray(v)) throw new ShapeError(`${path} must be a list`);
  return v;
}

function oneOf(v: unknown, options: readonly string[], path: string): void {
  if (typeof v !== "string" || !options.includes(v)) {
    throw new ShapeError(`${path} must be one of ${options.join(", ")}`);
  }
}

function checkArtwork(a: unknown, path: string): void {
  if (!isObj(a)) throw new ShapeError(`${path} is invalid`);
  str(a.src, `${path}.src`);
  str(a.alt, `${path}.alt`);
}

function checkMedia(m: unknown, path: string): void {
  if (!isObj(m)) throw new ShapeError(`${path} is invalid`);
  oneOf(m.type, ["image", "video", "embed"], `${path}.type`);
  str(m.alt, `${path}.alt`);
  str(m.caption, `${path}.caption`, true);
  if (m.type === "embed") str(m.url, `${path}.url`);
  else str(m.src, `${path}.src`);
  if (m.type === "video") str(m.poster, `${path}.poster`, true);
  if (m.focus !== undefined) {
    if (m.type === "embed") throw new ShapeError(`${path}.focus is only for images and videos`);
    if (typeof m.focus !== "number" || !Number.isFinite(m.focus) || m.focus < 0 || m.focus > 100) {
      throw new ShapeError(`${path}.focus must be a number from 0 to 100`);
    }
  }
}

function checkPanel(p: unknown, path: string): void {
  if (!isObj(p)) throw new ShapeError(`${path} is missing`);
  if (p.layout !== undefined) oneOf(p.layout, ["detail", "content"], `${path}.layout`);
  if (p.story !== undefined) {
    if (!isObj(p.story)) throw new ShapeError(`${path}.story is invalid`);
    str(p.story.headline, `${path}.story.headline`);
    str(p.story.subheadline, `${path}.story.subheadline`);
    if (p.story.hero !== undefined) checkMedia(p.story.hero, `${path}.story.hero`);
    arr(p.story.blocks, `${path}.story.blocks`).forEach((b, i) => {
      const where = `${path}.story.blocks[${i}]`;
      if (!isObj(b)) throw new ShapeError(`${where} is invalid`);
      str(b.title, `${where}.title`);
      str(b.body, `${where}.body`);
      oneOf(b.imageSide, ["left", "right"], `${where}.imageSide`);
      if (b.image !== undefined) checkArtwork(b.image, `${where}.image`);
    });
  }
  str(p.kind, `${path}.kind`);
  str(p.summary, `${path}.summary`);
  if (p.artwork !== undefined) checkArtwork(p.artwork, `${path}.artwork`);
  arr(p.info, `${path}.info`).forEach((r, i) => {
    if (!isObj(r)) throw new ShapeError(`${path}.info[${i}] is invalid`);
    str(r.label, `${path}.info[${i}].label`);
    str(r.value, `${path}.info[${i}].value`);
  });
  arr(p.actions, `${path}.actions`).forEach((a, i) => {
    if (!isObj(a)) throw new ShapeError(`${path}.actions[${i}] is invalid`);
    str(a.label, `${path}.actions[${i}].label`);
    oneOf(a.target, ["email", "linkedin", "cv", "url"], `${path}.actions[${i}].target`);
    str(a.url, `${path}.actions[${i}].url`, true);
    if (typeof a.primary !== "boolean") throw new ShapeError(`${path}.actions[${i}].primary must be true/false`);
  });
  arr(p.media, `${path}.media`).forEach((m, i) => checkMedia(m, `${path}.media[${i}]`));
  const bg = p.background;
  if (!isObj(bg)) throw new ShapeError(`${path}.background is missing`);
  oneOf(bg.mode, ["default", "color", "gradient", "image"], `${path}.background.mode`);
  if (bg.mode === "color") str(bg.color, `${path}.background.color`);
  if (bg.mode === "gradient") {
    str(bg.from, `${path}.background.from`);
    str(bg.to, `${path}.background.to`);
    if (typeof bg.angle !== "number") throw new ShapeError(`${path}.background.angle must be a number`);
  }
  if (bg.mode === "image") str(bg.src, `${path}.background.src`);
}

function checkNode(n: unknown, path: string, depth: number): void {
  if (depth > 8) throw new ShapeError(`${path} is nested too deeply`);
  if (!isObj(n)) throw new ShapeError(`${path} is invalid`);
  str(n.id, `${path}.id`);
  if (!/^[\w-]{1,64}$/.test(n.id as string)) throw new ShapeError(`${path}.id has invalid characters`);
  str(n.name, `${path}.name`);
  oneOf(n.type, ["folder", "page", "link"], `${path}.type`);
  str(n.url, `${path}.url`, true);
  if (n.icon !== undefined) {
    if (!isObj(n.icon)) throw new ShapeError(`${path}.icon is invalid`);
    const hasSrc = n.icon.src !== undefined;
    const hasGlyph = n.icon.glyph !== undefined;
    if (hasSrc === hasGlyph) throw new ShapeError(`${path}.icon needs an image or one symbol`);
    if (hasSrc) str(n.icon.src, `${path}.icon.src`);
    if (hasGlyph) {
      str(n.icon.glyph, `${path}.icon.glyph`);
      const problem = glyphProblem(n.icon.glyph as string);
      if (problem) throw new ShapeError(`${path}.icon: ${problem}`);
    }
  }
  checkPanel(n.panel, `${path}.panel`);
  const kids = arr(n.children, `${path}.children`);
  if (n.type !== "folder" && kids.length) throw new ShapeError(`${path}: only folders can contain items`);
  kids.forEach((c, i) => checkNode(c, `${path}.children[${i}]`, depth + 1));
}

/** Throws with a readable message if `value` isn't a SiteContent. */
export function assertContent(value: unknown): asserts value is SiteContent {
  if (!isObj(value)) throw new ShapeError("Content must be an object");
  if (value.schema !== 1) throw new ShapeError("Unknown content schema");
  const p = value.profile;
  if (!isObj(p)) throw new ShapeError("profile is missing");
  for (const k of ["name", "tagline", "email", "linkedin", "cv"] as const) str(p[k], `profile.${k}`);
  checkPanel(value.root, "root");
  arr(value.tree, "tree").forEach((n, i) => checkNode(n, `tree[${i}]`, 0));
}

export function shapeError(e: unknown): string | null {
  return e instanceof ShapeError ? e.message : null;
}

/* ---------- Publish checks: what must be true before going live ---------- */

export type Issue = {
  /** "profile", "root" or a tree node id; the admin jumps there. */
  where: string;
  label: string;
  message: string;
};

const isHttpUrl = (s: string | undefined) => {
  try {
    const u = new URL(s ?? "");
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

function mediaIssue(m: Panel["media"][number], name: string, where: string, label: string, out: Issue[]) {
  if (!m.alt.trim()) out.push({ where, label, message: `“${name}” needs a description (alt text).` });
  if (m.type === "embed" && !embedSrc(m.url)) {
    out.push({ where, label, message: `“${name}” must be a YouTube, Vimeo or Cloudflare Stream link.` });
  }
}

function panelIssues(p: Panel, where: string, label: string, out: Issue[]) {
  if (p.layout === "content") {
    const story = p.story;
    if (!story?.headline.trim()) {
      out.push({ where, label, message: "Content panel needs a headline." });
    }
    if (story?.hero) mediaIssue(story.hero, "Hero", where, label, out);
    story?.blocks.forEach((b, i) => {
      const name = b.title.trim() || `Row ${i + 1}`;
      if (!b.title.trim() && !b.body.trim() && !b.image) {
        out.push({ where, label, message: `${name} is empty.` });
      }
      if (b.image && !b.image.alt.trim()) {
        out.push({ where, label, message: `${name} image needs a description (alt text).` });
      }
    });
  }
  if (p.artwork && !p.artwork.alt.trim()) {
    out.push({ where, label, message: "Preview artwork needs a description (alt text)." });
  }
  p.actions.forEach((a, i) => {
    if (!a.label.trim()) out.push({ where, label, message: `Button ${i + 1} needs a label.` });
    if (a.target === "url" && !isHttpUrl(a.url)) {
      out.push({ where, label, message: `Button “${a.label || i + 1}” needs a valid web address.` });
    }
  });
  p.media.forEach((m, i) => {
    mediaIssue(m, m.caption || `Media item ${i + 1}`, where, label, out);
  });
  if (p.background.mode === "image" && !p.background.src) {
    out.push({ where, label, message: "Background image is missing." });
  }
}

export function publishIssues(content: SiteContent): Issue[] {
  const out: Issue[] = [];
  const { profile } = content;
  if (!profile.name.trim()) out.push({ where: "profile", label: "Profile", message: "Name is empty." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
    out.push({ where: "profile", label: "Profile", message: "Email address isn’t valid." });
  }
  if (!isHttpUrl(profile.linkedin)) {
    out.push({ where: "profile", label: "Profile", message: "LinkedIn needs a full web address." });
  }
  panelIssues(content.root, "profile", "Profile", out);

  const seen = new Set<string>();
  const walk = (nodes: TreeNode[]) => {
    for (const n of nodes) {
      const label = n.name || "Untitled";
      if (seen.has(n.id)) out.push({ where: n.id, label, message: "Duplicate item id." });
      seen.add(n.id);
      if (!n.name.trim()) out.push({ where: n.id, label, message: "Name is empty." });
      if (n.type === "link" && !isHttpUrl(n.url)) {
        out.push({ where: n.id, label, message: "Link needs a valid web address." });
      }
      panelIssues(n.panel, n.id, label, out);
      walk(n.children);
    }
  };
  walk(content.tree);
  return out;
}
