import type {
  Background,
  MediaItem,
  NodeIcon,
  Panel,
  PanelAction,
  Profile,
  SiteContent,
  Story,
  TreeNode,
} from "./types";

export const DEFAULT_MEDIA_BACKGROUND = "#181818";

/* ---------- Tree ---------- */

export function findNode(nodes: TreeNode[], id: string): TreeNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    const hit = findNode(n.children, id);
    if (hit) return hit;
  }
  return null;
}

/** Root panel for "root", otherwise the node's panel. */
export function panelFor(content: SiteContent, id: string): Panel | null {
  if (id === "root") return content.root;
  return findNode(content.tree, id)?.panel ?? null;
}

/** Wide story layout. Anything else, including a missing field, is the detail column. */
export function isContentPanel(panel: Panel | null | undefined): boolean {
  return panel?.layout === "content";
}

export function emptyStory(): Story {
  return { headline: "", subheadline: "", blocks: [] };
}

export function findParentId(nodes: TreeNode[], id: string, parent: string | null = null): string | null | undefined {
  for (const n of nodes) {
    if (n.id === id) return parent;
    const hit = findParentId(n.children, id, n.id);
    if (hit !== undefined) return hit;
  }
  return undefined;
}

export function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, c) => sum + 1 + countDescendants(c), 0);
}

/* ---------- Links ---------- */

export function actionHref(action: PanelAction, profile: Profile): string {
  switch (action.target) {
    case "email":
      return `mailto:${profile.email}`;
    case "linkedin":
      return profile.linkedin;
    case "cv":
      return profile.cv;
    default:
      return action.url ?? "";
  }
}

export function isExternal(action: PanelAction): boolean {
  return action.target === "url" || action.target === "linkedin";
}

/* ---------- Media ---------- */

export function backgroundCss(bg: Background | undefined): string {
  switch (bg?.mode) {
    case "color":
      return bg.color;
    case "gradient":
      return `linear-gradient(${bg.angle}deg, ${bg.from} 0%, ${bg.to} 100%)`;
    case "image":
      return `#000 url("${bg.src.replace(/["\\]/g, "")}") center / cover no-repeat`;
    default:
      return DEFAULT_MEDIA_BACKGROUND;
  }
}

/**
 * Turns a YouTube, Vimeo or Cloudflare Stream link into its embeddable player URL.
 * Returns null for anything else, so arbitrary sites can't be framed.
 */
export function embedSrc(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "");
  const id = (s: string | null | undefined) => (s && /^[\w-]+$/.test(s) ? s : null);

  if (host === "youtube.com" || host === "m.youtube.com") {
    const v = id(u.searchParams.get("v")) ?? id(u.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1]);
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "youtu.be") {
    const v = id(u.pathname.slice(1));
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const v = u.pathname.match(/(\d+)/)?.[1];
    return v ? `https://player.vimeo.com/video/${v}` : null;
  }
  if (host === "iframe.videodelivery.net" || /^customer-[\w-]+\.cloudflarestream\.com$/.test(host)) {
    const v = id(u.pathname.split("/").filter(Boolean)[0]);
    return v ? `https://iframe.videodelivery.net/${v}` : null;
  }
  return null;
}

export function mediaKey(item: MediaItem, index: number): string {
  return `${index}:${item.type === "embed" ? item.url : item.src}`;
}

/* ---------- New items ---------- */

export function emptyPanel(kind: string): Panel {
  return { kind, summary: "", info: [], actions: [], media: [], background: { mode: "default" } };
}

export function slugId(name: string, taken: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .slice(0, 40) || "item";
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  return id;
}

/* ---------- Folder icons ---------- */

/** The pasted emoji or SF Symbol, when the icon isn't an uploaded image. */
export function iconGlyph(icon: NodeIcon | undefined): string {
  return icon && "glyph" in icon ? icon.glyph : "";
}

/**
 * One pasted character is an icon. A typed name like `folder.fill` is not:
 * the SF Symbols app has to be copied as the glyph, not the name.
 */
export function glyphProblem(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (/^[A-Za-z0-9. _-]+$/.test(v)) return "Paste the symbol itself, not its name.";
  const count = [...new Intl.Segmenter().segment(v)].length;
  if (count > 1) return "Use one emoji or symbol.";
  return null;
}

export function allIds(nodes: TreeNode[], out = new Set<string>()): Set<string> {
  for (const n of nodes) {
    out.add(n.id);
    allIds(n.children, out);
  }
  return out;
}
