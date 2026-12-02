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
  findParentId,
  isContentPanel,
  isExternal,
  mediaKey,
  panelFor,
} from "@/lib/content/helpers";
import type { MediaItem, PanelAction, Profile, SiteContent, StoryBlock, TreeNode } from "@/lib/content/types";
import TargetCursor from "../TargetCursor";
import { IconArrowUpRight, IconDisclosure, IconDownload } from "../Icons";
import { BranchGroup } from "./BranchLines";
import "./BranchedMenu.css";
import { FolderIcon, ItemIcon } from "./FolderIcon";

gsap.registerPlugin(useGSAP, Flip);

/** True when `id` is this node or any descendant. */
function nodeContains(node: TreeNode, id: string): boolean {
  if (node.id === id) return true;
  return node.children.some((child) => nodeContains(child, id));
}

function activeChildIndex(nodes: TreeNode[], selected: string) {
  return nodes.findIndex((node) => nodeContains(node, selected));
}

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

function ActionButton({
  action,
  profile,
  projectName,
}: {
  action: PanelAction;
  profile: Profile;
  projectName: string;
}) {
  const href = actionHref(action, profile);
  // A Drive (or any https) CV is a page, not a file the browser can save.
  const cvIsLink = action.target === "cv" && /^https?:\/\//.test(href);
  const external = isExternal(action) || cvIsLink;
  const download = action.target === "cv" && !cvIsLink;
  return (
    <a
      className={`push-button cursor-target${action.primary ? " is-default" : ""}`}
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      download={download ? "" : undefined}
      data-cursor-label={action.label}
      onClick={(e) => {
        if (!external) return;
        const where = action.label || projectName;
        if (!window.confirm(`Open “${where}” in a new tab?`)) {
          e.preventDefault();
        }
      }}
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
        ) : (
          <ItemIcon icon={node?.icon} className="preview-folder" sizes="128px" />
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
            <ActionButton
              key={`${i}:${a.label}`}
              action={a}
              profile={content.profile}
              projectName={name}
            />
          ))}
        </div>
      ) : null}
    </aside>
  );
}

/* ---------- Media column (scrolling images and videos) ---------- */

function MediaFigure({ item, figureClass }: { item: MediaItem; figureClass?: string }) {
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
        preload="none"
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
    <figure className={figureClass ?? `media-item is-${item.type}`}>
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

/* ---------- Content panel (wide story) ---------- */

function StoryRow({ block }: { block: StoryBlock }) {
  return (
    <article className={`content-block${block.image ? ` is-image-${block.imageSide}` : " is-text"}`}>
      <div className="content-copy">
        {block.title ? <h3>{block.title}</h3> : null}
        {block.body ? <p>{block.body}</p> : null}
      </div>
      {block.image ? (
        <figure className="content-block-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={block.image.src}
            alt={block.image.alt}
            loading="lazy"
            decoding="async"
          />
        </figure>
      ) : null}
    </article>
  );
}

function ContentPanel({ content, id, hidden }: { content: SiteContent; id: string; hidden: boolean }) {
  const node = id === "root" ? null : findNode(content.tree, id);
  const panel = panelFor(content, id);
  const story = panel?.story;
  const name = node ? node.name : content.profile.name;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [id]);

  return (
    <section className="content-panel" aria-label="Content" inert={hidden}>
      <div ref={scrollRef} className="content-scroll">
        {story?.hero ? (
          <MediaFigure item={story.hero} figureClass={`content-hero is-${story.hero.type}`} />
        ) : null}
        <header className="content-head">
          <div className="content-titles">
            <h2>{story?.headline || name}</h2>
            {story?.subheadline ? <p>{story.subheadline}</p> : null}
          </div>
          {panel?.actions.length ? (
            <div className="content-actions">
              {panel.actions.map((a, i) => (
                <ActionButton
                  key={`${i}:${a.label}`}
                  action={a}
                  profile={content.profile}
                  projectName={story?.headline || name}
                />
              ))}
            </div>
          ) : null}
        </header>
        {story?.blocks.length ? (
          <div className="content-blocks">
            {story.blocks.map((block, i) => (
              <StoryRow key={`${i}:${block.title}`} block={block} />
            ))}
          </div>
        ) : null}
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

function TreeItem({
  node,
  level,
  headRef,
  ...props
}: TreeProps & {
  node: TreeNode;
  level: number;
  headRef?: (el: HTMLElement | null) => void;
}) {
  const { expanded, selected, tabStop, onRowClick, onDisclosure } = props;
  const open = expanded.has(node.id);
  const hasKids = node.children.length > 0;
  const isSelected = selected === node.id;
  const labelId = `tree-label-${node.id}`;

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
        ref={headRef}
        className={`tree-row cursor-target${isSelected ? " is-selected" : ""}`}
        data-cursor-label={node.name}
        onClick={() => onRowClick(node)}
      >
        <ItemIcon
          icon={node.icon}
          className="row-folder"
          fallback={node.type === "folder" ? "folder" : "dot"}
        />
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
        <div className={`branch-clip${open ? " is-open" : ""}`} inert={!open}>
          <div className="branch-clip-inner">
            <BranchGroup
              count={node.children.length}
              activeIndex={activeChildIndex(node.children, selected)}
              shown={open}
            >
              {(registerHead) =>
                node.children.map((child, i) => (
                  <TreeItem
                    key={child.id}
                    node={child}
                    level={level + 1}
                    headRef={registerHead(i)}
                    {...props}
                  />
                ))
              }
            </BranchGroup>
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
  const leavePending = useRef(false);
  const [open, setOpen] = useState(false);
  const [entering, setEntering] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState("root");
  // Media stays mounted so its track can animate closed.
  // Content stays one frame so the story track can snap shut, then drops.
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [contentId, setContentId] = useState<string | null>(null);

  useGSAP(
    () => {
      if (!flipState.current) return;
      const reduced = prefersReducedMotion();
      const state = flipState.current;
      flipState.current = null;

      // Layout is already at the destination. Only the folder FLIPs between sizes.
      // Include root branch lines so they fade with the rows, not via their own CSS.
      const chrome =
        ".hero-title, .tree > .branched-menu__tree > .branched-menu__lines, .tree > .branched-menu__tree > .branch > .tree-item > .tree-row, .media, .preview";

      if (reduced) {
        setEntering(false);
        Flip.from(state, {
          duration: 0,
          absolute: false,
          simple: true,
          targets: '[data-flip-id="folder"]',
        });
        return;
      }

      if (open) {
        // Hold chrome invisible until the folder settles, then opacity-only fade in place.
        gsap.set(chrome, { opacity: 0 });
        Flip.from(state, {
          duration: 0.55,
          ease: "power2.inOut",
          absolute: false,
          simple: true,
          targets: '[data-flip-id="folder"]',
          onComplete: () => {
            gsap.to(chrome, {
              opacity: 1,
              duration: 0.28,
              ease: "power1.out",
              overwrite: "auto",
              onComplete: () => setEntering(false),
            });
          },
        });
        return;
      }

      // Closing: Flip with grid snapped, then fade the centered name in.
      // Hero may still carry opacity:0 from the exit fade — keep it hidden until Flip settles.
      gsap.set(".hero-title", { opacity: 0 });
      Flip.from(state, {
        duration: 0.55,
        ease: "power2.inOut",
        absolute: false,
        simple: true,
        targets: '[data-flip-id="folder"]',
        onComplete: () => {
          setEntering(false);
          gsap.to(".hero-title", {
            opacity: 1,
            duration: 0.28,
            ease: "power1.out",
            overwrite: "auto",
            onComplete: () => gsap.set(".hero-title", { clearProps: "opacity" }),
          });
        },
      });
    },
    { dependencies: [open], scope: rootRef },
  );

  useEffect(() => {
    if (!open) leavePending.current = false;
  }, [open]);

  const enter = () => {
    if (open || leavePending.current) return;
    if (!prefersReducedMotion()) {
      flipState.current = Flip.getState('[data-flip-id="folder"]');
      // Snap grid for the Flip beat so the preview column doesn't grow under the folder.
      setEntering(true);
    }
    setOpen(true);
  };

  const exit = () => {
    if (!open || leavePending.current) return;
    leavePending.current = true;
    const reduced = prefersReducedMotion();

    const finish = () => {
      if (!reduced) {
        flipState.current = Flip.getState('[data-flip-id="folder"]');
        // Snap grid while Flip runs back to center — avoids fighting column collapse.
        setEntering(true);
      }
      setSelected("root");
      setExpanded(new Set());
      setMediaId(null);
      setContentId(null);
      setOpen(false);
    };

    if (reduced) {
      finish();
      return;
    }

    const targets = rootRef.current?.querySelectorAll(
      ".hero-title, .tree > .branched-menu__tree > .branched-menu__lines, .tree > .branched-menu__tree > .branch > .tree-item > .tree-row, .media, .preview, .content-panel",
    );
    if (!targets?.length) {
      finish();
      return;
    }
    gsap.to(targets, {
      opacity: 0,
      duration: 0.2,
      ease: "power1.in",
      overwrite: "auto",
      onComplete: () => {
        // Keep opacity:0. clearProps here used to flash the open UI back on before unmount.
        // Tree/preview unmount while hidden; the reused hero-title stays at 0 into the Flip.
        finish();
      },
    });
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

  const focusRoot = () => {
    rootRef.current?.querySelector<HTMLElement>(".root-folder")?.focus();
  };

  const selectRoot = () => {
    setSelected("root");
    focusRoot();
  };

  const enterFirstChild = () => {
    const first = tree[0];
    if (!first) return;
    setSelected(first.id);
    focusNode(first.id);
  };

  /** Collapse the focused folder, its parent, or leave to onboard when nothing remains. */
  const collapseOrExit = () => {
    if (!open) return;
    if (selected !== "root") {
      const node = findNode(tree, selected);
      if (node && node.children.length && expanded.has(node.id)) {
        setNodeOpen(node.id, false);
        return;
      }
      const parentId = findParentId(tree, selected);
      if (parentId) {
        setNodeOpen(parentId, false);
        setSelected(parentId);
        focusNode(parentId);
        return;
      }
    }
    exit();
  };
  const collapseOrExitRef = useRef(collapseOrExit);
  collapseOrExitRef.current = collapseOrExit;

  /** On a narrow screen media and preview sit below the tree, so bring them into view. */
  const revealPreview = () => {
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    rootRef.current?.querySelector(".content-panel, .media, .preview")?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  };

  const openLink = (node: TreeNode) => {
    // A content panel carries its own buttons, so the row click opens the story.
    if (node.type === "link" && node.url && !isContentPanel(node.panel)) {
      window.open(node.url, "_blank", "noopener,noreferrer");
    }
  };

  // Finder: click selects. Here a click on a closed folder also opens it,
  // and a click on the already-selected folder toggles it.
  // Content-layout folders show the story on select, so scroll them into view
  // on narrow screens even when they still have children (Role / Try, etc.).
  const onRowClick = (node: TreeNode) => {
    if (node.children.length) {
      setNodeOpen(node.id, selected === node.id ? !expanded.has(node.id) : true);
    }
    if (!node.children.length || isContentPanel(node.panel)) {
      revealPreview();
    }
    setSelected(node.id);
    openLink(node);
  };

  const onDisclosure = (node: TreeNode) => setNodeOpen(node.id, !expanded.has(node.id));

  const onRootFolderClick = () => {
    if (!open) enter();
    else if (selected === "root") exit();
    else setSelected("root");
  };

  // From the root folder, → / ↓ move into the first child like a Finder outline.
  const onRootKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      if (!tree[0]) return;
      e.preventDefault();
      enterFirstChild();
    }
  };

  // Esc works from the tree or root folder — not only when a row is focused.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      collapseOrExitRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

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
        else selectRoot();
        break;
      case "ArrowRight":
        if (hasKids && !isOpen) setNodeOpen(node.id, true);
        else if (hasKids) move(node.children[0].id);
        break;
      case "ArrowLeft":
        if (hasKids && isOpen) setNodeOpen(node.id, false);
        else if (parentId) move(parentId);
        else selectRoot();
        break;
      case "Home":
        move(rows[0].node.id);
        break;
      case "End":
        move(rows[rows.length - 1].node.id);
        break;
      case " ":
        // Space selects (and opens links). Expand/collapse stays on ←→ / disclosure.
        setSelected(node.id);
        openLink(node);
        break;
      case "Enter":
        setSelected(node.id);
        if (hasKids) setNodeOpen(node.id, !isOpen);
        else openLink(node);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  // When root is selected, keep roving tabindex off the tree so focus stays on the folder.
  const tabStop =
    selected !== "root" && findNode(tree, selected) ? selected : "";
  const selectedPanel = panelFor(content, selected);
  const hasContent = isContentPanel(selectedPanel);
  const hasMedia = !hasContent && Boolean(selectedPanel?.media.length);

  if (hasMedia && mediaId !== selected) setMediaId(selected);
  if (hasContent && contentId !== selected) setContentId(selected);

  // The story track no longer transitions, so nothing fires transitionend to
  // drop it. Clear on the frame after the snap.
  useEffect(() => {
    if (!hasContent && contentId) setContentId(null);
  }, [hasContent, contentId]);

  return (
    <div
      ref={rootRef}
      className={`finder${open ? " is-open" : " is-onboard"}${entering ? " is-entering" : ""}${hasMedia ? " has-media" : ""}${hasContent ? " has-content" : ""}${contentId ? " has-content-pane" : ""}`}
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget) return;
        if (!hasMedia) setMediaId(null);
        if (!hasContent) setContentId(null);
      }}
    >
      <TargetCursor
        container={rootRef}
        spinDuration={2}
        hideDefaultCursor
        parallaxOn
        showLabel={false}
        clickSqueeze={0.2}
        cursorColor="#ffffff"
        cursorColorOnTarget="#0a84ff"
      />
      <main className="finder-main">
        <div className="hero-row">
          <button
            type="button"
            className={`root-folder cursor-target${open && selected === "root" ? " is-selected" : ""}`}
            data-flip-id="folder"
            data-cursor-label={open && selected === "root" ? "Close" : "Open"}
            onClick={onRootFolderClick}
            onKeyDown={onRootKeyDown}
            aria-label={
              open
                ? selected === "root"
                  ? `Close ${profile.name}`
                  : `${profile.name}, folder`
                : `Open ${profile.name}`
            }
          >
            <FolderIcon sizes="176px" priority />
          </button>
          <h1 className="hero-title">
            {open ? (
              <>
                <span className="hero-name">{profile.name}</span>
                {profile.tagline ? (
                  <>
                    <span className="sr-only"> — </span>
                    <span className="hero-line">{profile.tagline}</span>
                  </>
                ) : null}
              </>
            ) : (
              <button
                type="button"
                className="cursor-target"
                data-cursor-label="Enter"
                tabIndex={-1}
                onClick={enter}
              >
                <span className="hero-name">{profile.name}</span>
              </button>
            )}
          </h1>
        </div>

        {open ? (
          <div className="branched-tree tree">
            <BranchGroup
              count={tree.length}
              activeIndex={activeChildIndex(tree, selected)}
              shown
              listRef={treeRef}
              role="tree"
              aria-label={profile.name}
              onKeyDown={onTreeKeyDown}
            >
              {(registerHead) =>
                tree.map((node, i) => (
                  <TreeItem
                    key={node.id}
                    node={node}
                    level={1}
                    headRef={registerHead(i)}
                    expanded={expanded}
                    selected={selected}
                    tabStop={tabStop}
                    onRowClick={onRowClick}
                    onDisclosure={onDisclosure}
                  />
                ))
              }
            </BranchGroup>
          </div>
        ) : null}
      </main>
      {open && mediaId && panelFor(content, mediaId) ? (
        <MediaColumn content={content} id={mediaId} hidden={!hasMedia} />
      ) : null}
      {open && contentId && panelFor(content, contentId) ? (
        <ContentPanel content={content} id={contentId} hidden={!hasContent} />
      ) : null}
      {open && !hasContent ? <Preview content={content} id={selected} /> : null}
    </div>
  );
}
