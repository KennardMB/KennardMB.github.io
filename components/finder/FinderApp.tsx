"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  actionHref,
  backgroundCss,
  embedSrc,
  findNode,
  isExternal,
  mediaKey,
  panelFor,
} from "@/lib/content/helpers";
import type { MediaItem, PanelAction, Profile, SiteContent, TreeNode } from "@/lib/content/types";
import { IconArrowUpRight, IconDisclosure, IconDownload } from "../Icons";
import { CustomIcon, FileDot, FolderIcon } from "./FolderIcon";

gsap.registerPlugin(useGSAP, Flip);

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Outline-view helpers ---------- */

type VisibleRow = { node: TreeNode; parentId: string | null };

/** Rows a user can currently reach with the arrow keys, top to bottom. */
function visibleRows(
  nodes: TreeNode[],
  expanded: Set<string>,
  parentId: string | null = null,
): VisibleRow[] {
  return nodes.flatMap((node) => [
    { node, parentId },
    ...(expanded.has(node.id) ? visibleRows(node.children, expanded, node.id) : []),
  ]);
}

/* ---------- Preview pane (Finder's Preview column) ---------- */

function ActionButton({ action, profile }: { action: PanelAction; profile: Profile }) {
  const external = isExternal(action);
  const download = action.target === "cv";
  return (
    <a
      className={`push-button${action.primary ? " is-default" : ""}`}
      href={actionHref(action, profile)}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      download={download ? "" : undefined}
    >
      {action.label}
      {external ? <IconArrowUpRight /> : null}
      {download ? <IconDownload /> : null}
    </a>
  );
}

function Preview({ content, id }: { content: SiteContent; id: string }) {
  const node = id === "root" ? null : findNode(content.tree, id);
  const panel = panelFor(content, id);
  const name = node ? node.name : content.profile.name;

  return (
    <aside className="preview" aria-label="Preview">
      <div className={`preview-stage${panel?.artwork ? " has-art" : ""}`}>
        {panel?.artwork ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={panel.artwork.src} alt={panel.artwork.alt} />
        ) : node?.icon ? (
          <CustomIcon className="preview-folder" src={node.icon.src} />
        ) : (
          <FolderIcon className="preview-folder" sizes="128px" />
        )}
      </div>

      <h2 className="preview-name">{name}</h2>
      <p className="preview-kind">{panel?.kind || "Folder"}</p>

      {panel?.summary ? <p className="preview-summary">{panel.summary}</p> : null}

      {panel?.info.length ? (
        <section className="preview-info" aria-labelledby="preview-info-title">
          <h3 id="preview-info-title">Information</h3>
          <dl>
            {panel.info.map((row, i) => (
              <div className="info-row" key={`${i}:${row.label}`}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {panel?.actions.length ? (
        <div className="preview-actions">
          {panel.actions.map((a, i) => (
            <ActionButton key={`${i}:${a.label}`} action={a} profile={content.profile} />
          ))}
        </div>
      ) : null}
    </aside>
  );
}

/* ---------- Media column (scrolling images and videos) ---------- */

function MediaFigure({ item }: { item: MediaItem }) {
  let body: React.ReactNode;
  if (item.type === "video") {
    body = (
      <video
        src={item.src}
        poster={item.poster}
        aria-label={item.alt}
        controls
        playsInline
        muted
        loop
        preload="metadata"
      />
    );
  } else if (item.type === "embed") {
    const src = embedSrc(item.url);
    body = src ? (
      <iframe
        src={src}
        title={item.alt}
        loading="lazy"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    ) : null;
  } else {
    // eslint-disable-next-line @next/next/no-img-element
    body = <img src={item.src} alt={item.alt} loading="lazy" decoding="async" />;
  }
  if (!body) return null;
  return (
    <figure className={`media-item is-${item.type}`}>
      {body}
      {item.caption ? <figcaption>{item.caption}</figcaption> : null}
    </figure>
  );
}

function MediaColumn({ content, id, hidden }: { content: SiteContent; id: string; hidden: boolean }) {
  const panel = panelFor(content, id);
  const media = panel?.media ?? [];
  const background = backgroundCss(panel?.background);
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the outgoing background underneath so the new one can fade in over it.
  const [layers, setLayers] = useState({ current: background, previous: background });
  if (layers.current !== background) {
    setLayers({ current: background, previous: layers.current });
  }

  // A new selection starts at its first item.
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0, left: 0 });
  }, [id]);

  const count = `${media.length} ${media.length === 1 ? "item" : "items"}`;

  return (
    <section className="media" aria-label="Images and videos" inert={hidden}>
      <div className="media-backdrop" style={{ background: layers.previous }} aria-hidden="true" />
      <div
        key={layers.current}
        className="media-backdrop is-entering"
        style={{ background: layers.current }}
        aria-hidden="true"
      />
      <div ref={listRef} className="media-scroll">
        <header className="media-header">
          <h2>Media</h2>
          <span>{count}</span>
        </header>
        <div className="media-list">
          {media.map((item, i) => (
            <MediaFigure key={mediaKey(item, i)} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Tree ---------- */

type TreeProps = {
  expanded: Set<string>;
  selected: string;
  tabStop: string;
  onRowClick: (node: TreeNode) => void;
  onDisclosure: (node: TreeNode) => void;
};

function TreeItem({ node, level, ...props }: TreeProps & { node: TreeNode; level: number }) {
  const { expanded, selected, tabStop, onRowClick, onDisclosure } = props;
  const open = expanded.has(node.id);
  const hasKids = node.children.length > 0;
  const isSelected = selected === node.id;
  const clipRef = useRef<HTMLDivElement>(null);
  const labelId = `tree-label-${node.id}`;

  useGSAP(
    () => {
      if (!hasKids || !open || !clipRef.current || prefersReducedMotion()) return;
      const rows = clipRef.current.querySelectorAll(
        ":scope > .branch-clip-inner > .branch > .tree-item > .tree-row",
      );
      gsap.fromTo(
        rows,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: 0.24, stagger: 0.03, ease: "power2.out" },
      );
    },
    { dependencies: [open], revertOnUpdate: false },
  );

  return (
    <li
      className="tree-item"
      role="treeitem"
      aria-level={level}
      aria-selected={isSelected}
      aria-expanded={hasKids ? open : undefined}
      aria-labelledby={labelId}
      tabIndex={tabStop === node.id ? 0 : -1}
      data-node={node.id}
    >
      <div
        className={`tree-row${isSelected ? " is-selected" : ""}`}
        onClick={() => onRowClick(node)}
      >
        {node.icon ? (
          <CustomIcon className="row-folder" src={node.icon.src} />
        ) : node.type === "folder" ? (
          <FolderIcon className="row-folder" />
        ) : (
          <FileDot />
        )}
        <span id={labelId} className="tree-label">
          {node.name}
        </span>
        {node.type === "link" ? (
          <span className="row-accessory" aria-hidden="true">
            <IconArrowUpRight />
          </span>
        ) : null}
        {hasKids ? (
          <span
            className={`disclosure${open ? " is-open" : ""}`}
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              onDisclosure(node);
            }}
          >
            <IconDisclosure />
          </span>
        ) : null}
      </div>
      {hasKids ? (
        <div ref={clipRef} className={`branch-clip${open ? " is-open" : ""}`} inert={!open}>
          <div className="branch-clip-inner">
            <ul className="branch" role="group">
              {node.children.map((child) => (
                <TreeItem key={child.id} node={child} level={level + 1} {...props} />
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </li>
  );
}

/* ---------- App ---------- */

export function FinderApp({ content }: { content: SiteContent }) {
  const { profile, tree } = content;
  const rootRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLUListElement>(null);
  const flipState = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState("root");

  useGSAP(
    () => {
      if (!open || !flipState.current) return;
      const reduced = prefersReducedMotion();
      // Title, tree and preview are already in their final layout. Only the folder FLIPs.
      Flip.from(flipState.current, {
        duration: reduced ? 0 : 0.55,
        ease: "power2.inOut",
        absolute: false,
        simple: true,
        targets: '[data-flip-id="folder"]',
      });
      if (!reduced) {
        gsap.from([".hero-title", ".tree > .tree-item > .tree-row", ".media", ".preview"], {
          opacity: 0,
          duration: 0.35,
          ease: "power1.out",
          stagger: 0.03,
        });
      }
      flipState.current = null;
    },
    { dependencies: [open], scope: rootRef },
  );

  const enter = () => {
    if (open) return;
    if (!prefersReducedMotion()) {
      flipState.current = Flip.getState('[data-flip-id="folder"]');
    }
    setOpen(true);
  };

  const setNodeOpen = (id: string, value: boolean) =>
    setExpanded((prev) => {
      if (prev.has(id) === value) return prev;
      const next = new Set(prev);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });

  const focusNode = (id: string) => {
    treeRef.current?.querySelector<HTMLElement>(`[data-node="${id}"]`)?.focus();
  };

  /** On a narrow screen media and preview sit below the tree, so bring them into view. */
  const revealPreview = () => {
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    rootRef.current?.querySelector(".media, .preview")?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  };

  const openLink = (node: TreeNode) => {
    if (node.type === "link" && node.url) window.open(node.url, "_blank", "noopener,noreferrer");
  };

  // Finder: click selects. Here a click on a closed folder also opens it,
  // and a click on the already-selected folder toggles it.
  const onRowClick = (node: TreeNode) => {
    if (node.children.length) {
      setNodeOpen(node.id, selected === node.id ? !expanded.has(node.id) : true);
    } else {
      revealPreview();
    }
    setSelected(node.id);
    openLink(node);
  };

  const onDisclosure = (node: TreeNode) => setNodeOpen(node.id, !expanded.has(node.id));

  // macOS outline-view keyboard model.
  const onTreeKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-node]")?.dataset.node;
    if (!id) return;
    const rows = visibleRows(tree, expanded);
    const index = rows.findIndex((r) => r.node.id === id);
    if (index < 0) return;
    const { node, parentId } = rows[index];
    const hasKids = node.children.length > 0;
    const isOpen = expanded.has(node.id);

    const move = (target: string) => {
      setSelected(target);
      focusNode(target);
    };

    switch (e.key) {
      case "ArrowDown":
        if (index < rows.length - 1) move(rows[index + 1].node.id);
        break;
      case "ArrowUp":
        if (index > 0) move(rows[index - 1].node.id);
        break;
      case "ArrowRight":
        if (hasKids && !isOpen) setNodeOpen(node.id, true);
        else if (hasKids) move(node.children[0].id);
        break;
      case "ArrowLeft":
        if (hasKids && isOpen) setNodeOpen(node.id, false);
        else if (parentId) move(parentId);
        break;
      case "Home":
        move(rows[0].node.id);
        break;
      case "End":
        move(rows[rows.length - 1].node.id);
        break;
      case "Enter":
      case " ":
        setSelected(node.id);
        if (hasKids) setNodeOpen(node.id, !isOpen);
        else openLink(node);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const tabStop =
    selected !== "root" && findNode(tree, selected) ? selected : (tree[0]?.id ?? "");
  const hasMedia = Boolean(panelFor(content, selected)?.media.length);

  // The media column keeps showing the last item with media while its track
  // animates closed, then unmounts once the collapse finishes.
  const [mediaId, setMediaId] = useState<string | null>(null);
  if (hasMedia && mediaId !== selected) setMediaId(selected);

  return (
    <div
      ref={rootRef}
      className={`finder${open ? " is-open" : " is-onboard"}${hasMedia ? " has-media" : ""}`}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && !hasMedia) setMediaId(null);
      }}
    >
      <main className="finder-main">
        <div className="hero-row">
          <button
            type="button"
            className={`root-folder${open && selected === "root" ? " is-selected" : ""}`}
            data-flip-id="folder"
            onClick={() => (open ? setSelected("root") : enter())}
            aria-label={open ? `${profile.name}, folder` : `Open ${profile.name}`}
          >
            <FolderIcon sizes="176px" priority />
          </button>
          <h1 className="hero-title">
            {open ? (
              <>
                <span className="hero-name">{profile.name}</span>
                {profile.tagline ? <span className="hero-line"> — {profile.tagline}</span> : null}
              </>
            ) : (
              <button type="button" tabIndex={-1} onClick={enter}>
                <span className="hero-name">{profile.name}</span>
              </button>
            )}
          </h1>
        </div>

        {open ? (
          <ul
            ref={treeRef}
            className="tree branch"
            role="tree"
            aria-label={profile.name}
            onKeyDown={onTreeKeyDown}
          >
            {tree.map((node) => (
              <TreeItem
                key={node.id}
                node={node}
                level={1}
                expanded={expanded}
                selected={selected}
                tabStop={tabStop}
                onRowClick={onRowClick}
                onDisclosure={onDisclosure}
              />
            ))}
          </ul>
        ) : null}
      </main>
      {open && mediaId && panelFor(content, mediaId) ? (
        <MediaColumn content={content} id={mediaId} hidden={!hasMedia} />
      ) : null}
      {open ? <Preview content={content} id={selected} /> : null}
    </div>
  );
}
