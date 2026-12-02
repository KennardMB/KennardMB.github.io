/** Immutable edits to the content tree, used by the admin UI. */
import { allIds, emptyPanel, findNode, slugId } from "@/lib/content/helpers";
import type { NodeType, Panel, SiteContent, TreeNode } from "@/lib/content/types";

export function updateNode(
  nodes: TreeNode[],
  id: string,
  fn: (n: TreeNode) => TreeNode,
): TreeNode[] {
  return nodes.map((n) =>
    n.id === id ? fn(n) : { ...n, children: updateNode(n.children, id, fn) },
  );
}

export function removeNode(nodes: TreeNode[], id: string): TreeNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => ({ ...n, children: removeNode(n.children, id) }));
}

/** Inserts under `parentId` (null = top level) at `index` (default: end). */
export function insertNode(
  nodes: TreeNode[],
  parentId: string | null,
  node: TreeNode,
  index?: number,
): TreeNode[] {
  if (parentId === null) {
    const next = [...nodes];
    next.splice(index ?? next.length, 0, node);
    return next;
  }
  return updateNode(nodes, parentId, (p) => ({
    ...p,
    children: insertNode(p.children, null, node, index),
  }));
}

/** Moves a node one place up or down among its siblings. */
export function shiftNode(nodes: TreeNode[], id: string, delta: -1 | 1): TreeNode[] {
  const i = nodes.findIndex((n) => n.id === id);
  if (i >= 0) {
    const j = i + delta;
    if (j < 0 || j >= nodes.length) return nodes;
    const next = [...nodes];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  }
  return nodes.map((n) => ({ ...n, children: shiftNode(n.children, id, delta) }));
}

export function siblingPosition(nodes: TreeNode[], id: string): { index: number; count: number } | null {
  const i = nodes.findIndex((n) => n.id === id);
  if (i >= 0) return { index: i, count: nodes.length };
  for (const n of nodes) {
    const hit = siblingPosition(n.children, id);
    if (hit) return hit;
  }
  return null;
}

/** Moves a node into another folder (null = top level), at the end. */
export function relocateNode(nodes: TreeNode[], id: string, parentId: string | null): TreeNode[] {
  const node = findNode(nodes, id);
  if (!node || (parentId !== null && isInside(node, parentId))) return nodes;
  return insertNode(removeNode(nodes, id), parentId, node);
}

/** True if `id` is `node` itself or anywhere below it. */
export function isInside(node: TreeNode, id: string): boolean {
  return node.id === id || node.children.some((c) => isInside(c, id));
}

/** Every folder as "Projects ▸ Fira’s Pursuit", for the Location menu. */
export function folderPaths(nodes: TreeNode[], prefix = ""): { id: string; label: string; node: TreeNode }[] {
  return nodes.flatMap((n) =>
    n.type === "folder"
      ? [
          { id: n.id, label: prefix + n.name, node: n },
          ...folderPaths(n.children, `${prefix}${n.name} ▸ `),
        ]
      : [],
  );
}

const DEFAULT_NAME: Record<NodeType, string> = {
  folder: "untitled folder",
  page: "Untitled page",
  link: "Untitled link",
};

const DEFAULT_KIND: Record<NodeType, string> = {
  folder: "Folder",
  page: "Document",
  link: "Web link",
};

export function newNode(content: SiteContent, type: NodeType): TreeNode {
  const name = DEFAULT_NAME[type];
  return {
    id: slugId(name, allIds(content.tree)),
    name,
    type,
    ...(type === "link" ? { url: "https://" } : {}),
    panel: emptyPanel(DEFAULT_KIND[type]),
    children: [],
  };
}

export function updatePanel(
  content: SiteContent,
  id: string,
  fn: (p: Panel) => Panel,
): SiteContent {
  if (id === "root") return { ...content, root: fn(content.root) };
  return { ...content, tree: updateNode(content.tree, id, (n) => ({ ...n, panel: fn(n.panel) })) };
}

/* Small list helpers for info rows, buttons and media. */

export function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const j = index + delta;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[index], next[j]] = [next[j], next[index]];
  return next;
}

export function replaceAt<T>(list: T[], index: number, value: T): T[] {
  return list.map((v, i) => (i === index ? value : v));
}

export function removeAt<T>(list: T[], index: number): T[] {
  return list.filter((_, i) => i !== index);
}
