"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatDate } from "@/lib/admin/client";
import { mediaSlug } from "@/lib/admin/media-slug";
import {
  folderPaths,
  isInside,
  moveItem,
  removeAt,
  replaceAt,
  siblingPosition,
} from "@/lib/admin/tree-ops";
import { backgroundCss, countDescendants, embedSrc, emptyStory, findParentId, glyphProblem, iconGlyph } from "@/lib/content/helpers";
import type {
  Background,
  LinkTarget,
  MediaItem,
  NodeType,
  Panel,
  PanelLayout,
  Profile,
  SiteContent,
  Story,
  StoryBlock,
  TreeNode,
  VersionMeta,
} from "@/lib/content/types";
import { ItemIcon } from "../finder/FolderIcon";
import {
  Button,
  ColorWell,
  Group,
  IconButton,
  Row,
  Select,
  TextArea,
  TextField,
  Thumb,
  Toggle,
  UploadButton,
  type ConfirmRequest,
} from "./controls";

export type EditorKit = {
  confirm: (r: ConfirmRequest) => void;
  notify: (message: string, tone?: "error" | "info") => void;
};

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";
const MEDIA_ACCEPT = `${IMAGE_ACCEPT},video/mp4,video/webm`;
const ICON_ACCEPT = "image/png,image/webp,image/svg+xml,image/jpeg,image/avif,image/gif";

const isHttpUrl = (s: string | undefined) => {
  try {
    const u = new URL(s ?? "");
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

const required = (v: string | undefined) =>
  v?.trim() ? null : "Required. Describes the image for people using screen readers.";

/* ================= Panel (preview pane + media) ================= */

const LAYOUTS: { value: PanelLayout; label: string }[] = [
  { value: "detail", label: "Detail" },
  { value: "content", label: "Content" },
];

export function PanelEditor({
  panel,
  onChange,
  kit,
  project,
}: {
  panel: Panel;
  onChange: (fn: (p: Panel) => Panel) => void;
  kit: EditorKit;
  project?: string;
}) {
  const set = <K extends keyof Panel>(key: K, value: Panel[K]) =>
    onChange((p) => ({ ...p, [key]: value }));
  const layout = panel.layout ?? "detail";

  return (
    <>
      <Group
        title="Panel"
        footer={
          layout === "content"
            ? "The wide story. It takes more than half the window and replaces the detail column."
            : "The column on the right: artwork, summary, information and buttons."
        }
      >
        <Row label="Type">
          {(id) => (
            <Select
              id={id}
              value={layout}
              options={LAYOUTS}
              onChange={(v) =>
                onChange((p) =>
                  v === "content"
                    ? { ...p, layout: "content", story: p.story ?? emptyStory() }
                    : { ...p, layout: "detail" },
                )
              }
            />
          )}
        </Row>
      </Group>

      {layout === "content" ? (
        <>
          <StoryEditor panel={panel} onChange={onChange} kit={kit} project={project} />
          <ButtonsEditor
            panel={panel}
            set={set}
            note="Shown at the top right of the content panel, beside the headline."
          />
        </>
      ) : (
        <>
          <Group
            title="Preview Pane"
            footer="Shown in the right-hand column when this item is selected."
          >
            <Row label="Kind" hint="The grey line under the name, like “Folder – 3 items”.">
              {(id) => <TextField id={id} value={panel.kind} onChange={(v) => set("kind", v)} placeholder="Folder" />}
            </Row>
            <Row
              label="Summary"
              stacked
              hint="Markdown: ## smaller heading, **bold**, *italic*, `code`, [label](https://…), - bullets, 1. numbers."
            >
              {(id) => (
                <TextArea
                  id={id}
                  value={panel.summary}
                  onChange={(v) => set("summary", v)}
                  placeholder="A sentence or two about this item."
                />
              )}
            </Row>
            <Row label="Artwork" hint="Shown at the top of the pane. Without it, the folder icon is shown.">
              <div className="adm-inline">
                {panel.artwork ? <Thumb src={panel.artwork.src} kind="image" /> : null}
                <UploadButton
                  label={panel.artwork ? "Replace…" : "Choose Image…"}
                  purpose="image"
                  accept={IMAGE_ACCEPT}
                  project={project}
                  onError={(m) => kit.notify(m, "error")}
                  onUploaded={(r) => set("artwork", { src: r.src, alt: panel.artwork?.alt ?? "" })}
                />
                {panel.artwork ? (
                  <Button variant="plain" onClick={() => set("artwork", undefined)}>
                    Remove
                  </Button>
                ) : null}
              </div>
            </Row>
            {panel.artwork ? (
              <Row label="Artwork description" error={required(panel.artwork.alt)}>
                {(id) => (
                  <TextField
                    id={id}
                    value={panel.artwork!.alt}
                    invalid={!panel.artwork!.alt.trim()}
                    onChange={(v) => set("artwork", { ...panel.artwork!, alt: v })}
                    placeholder="What the image shows"
                  />
                )}
              </Row>
            ) : null}
          </Group>

          <InfoEditor panel={panel} set={set} />
          <ButtonsEditor panel={panel} set={set} />
          <MediaEditor panel={panel} set={set} kit={kit} project={project} />
          <BackgroundEditor panel={panel} set={set} kit={kit} project={project} />
        </>
      )}
    </>
  );
}

type Setter = <K extends keyof Panel>(key: K, value: Panel[K]) => void;

const SIDES: { value: StoryBlock["imageSide"]; label: string }[] = [
  { value: "right", label: "Image on the right" },
  { value: "left", label: "Image on the left" },
];

type StoryPatch = (fn: (story: Story) => Story) => void;

function StoryEditor({
  panel,
  onChange,
  kit,
  project,
}: {
  panel: Panel;
  onChange: (fn: (p: Panel) => Panel) => void;
  kit: EditorKit;
  project?: string;
}) {
  const story = panel.story ?? emptyStory();
  // Read the latest story inside the update. A keystroke must not clobber a
  // headline that was typed a moment earlier and not re-rendered yet.
  const patch: StoryPatch = (fn) =>
    onChange((p) => ({ ...p, story: fn(p.story ?? emptyStory()) }));

  return (
    <>
      <Group title="Story" footer="Headline under the hero. The subheadline is the smaller grey line.">
        <Row label="Headline" error={story.headline.trim() ? null : "Required before publishing."}>
          {(id) => (
            <TextField
              id={id}
              value={story.headline}
              invalid={!story.headline.trim()}
              placeholder="Headline"
              onChange={(v) => patch((s) => ({ ...s, headline: v }))}
            />
          )}
        </Row>
        <Row label="Subheadline">
          {(id) => (
            <TextField
              id={id}
              value={story.subheadline}
              placeholder="Subheading"
              onChange={(v) => patch((s) => ({ ...s, subheadline: v }))}
            />
          )}
        </Row>
      </Group>
      <HeroEditor story={story} patch={patch} kit={kit} project={project} />
      <BlocksEditor story={story} patch={patch} kit={kit} project={project} />
    </>
  );
}

function withHeroFocus(hero: Exclude<MediaItem, { type: "embed" }>, focus: number): MediaItem {
  const next = Math.min(100, Math.max(0, Math.round(focus)));
  if (next === 50) {
    const { focus: _removed, ...rest } = hero;
    return rest;
  }
  return { ...hero, focus: next };
}

/** How many pixels of the image sit outside the frame. 0 means a vertical drag can't reveal more. */
function verticalOverflow(frame: HTMLElement, media: HTMLImageElement | HTMLVideoElement): number {
  const natW = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const natH = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
  if (!natW || !natH || !frame.clientWidth || !frame.clientHeight) return 0;
  const scale = Math.max(frame.clientWidth / natW, frame.clientHeight / natH);
  return Math.max(0, natH * scale - frame.clientHeight);
}

function framedMedia(frame: HTMLElement | null): HTMLImageElement | HTMLVideoElement | null {
  const el = frame?.querySelector("img, video");
  return el instanceof HTMLImageElement || el instanceof HTMLVideoElement ? el : null;
}

function HeroReposition({
  src,
  poster,
  kind,
  focus,
  onFocus,
}: {
  src: string;
  poster?: string;
  kind: "image" | "video";
  focus: number;
  onFocus: (focus: number) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; focus: number; overflow: number } | null>(null);
  const liveRef = useRef(focus);
  const focusRef = useRef(focus);
  focusRef.current = focus;
  const [mode, setMode] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [live, setLive] = useState<number | null>(null);
  const [overflow, setOverflow] = useState<number | null>(null);
  const shown = live ?? focus;

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const media = framedMedia(frame);
      if (media) setOverflow(verticalOverflow(frame, media));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    const media = framedMedia(frame);
    media?.addEventListener("load", measure);
    media?.addEventListener("loadedmetadata", measure);
    return () => {
      observer.disconnect();
      media?.removeEventListener("load", measure);
      media?.removeEventListener("loadedmetadata", measure);
    };
  }, [src, kind]);

  useEffect(() => {
    if (mode) frameRef.current?.focus();
  }, [mode]);

  const commit = (value: number) => {
    const next = Math.min(100, Math.max(0, Math.round(value)));
    setLive(null);
    if (next !== focusRef.current) {
      focusRef.current = next;
      onFocus(next);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!mode || (e.target as HTMLElement).closest("button")) return;
    const frame = frameRef.current;
    const media = framedMedia(frame);
    if (!frame || !media) return;
    const room = verticalOverflow(frame, media);
    if (room < 1) return;
    drag.current = { y: e.clientY, focus: shown, overflow: room };
    liveRef.current = shown;
    // A real pointer can be captured so the drag continues outside the frame.
    // Synthetic events have no active pointer id and throw here.
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* keep tracking moves that still hit the frame */
    }
    setDragging(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const next = Math.min(100, Math.max(0, d.focus - ((e.clientY - d.y) / d.overflow) * 100));
    liveRef.current = next;
    setLive(next);
  };

  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    commit(liveRef.current);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!mode) return;
    if (e.key === "Escape") {
      drag.current = null;
      setDragging(false);
      setLive(null);
      setMode(false);
      return;
    }
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    // ArrowUp moves the image up, so the frame shows lower in the picture.
    commit(focusRef.current + (e.key === "ArrowUp" ? 1 : -1));
  };

  const fitted = overflow !== null && overflow < 1;

  return (
    <div className="adm-hero-stage">
      <div
        ref={frameRef}
        className={`adm-hero-crop${mode ? " is-reposition" : ""}${dragging ? " is-dragging" : ""}`}
        tabIndex={mode ? 0 : -1}
        aria-label={
          mode
            ? `Header image. Drag to reposition. Currently ${Math.round(shown)} percent from the top.`
            : "Header image"
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        {kind === "video" ? (
          <video src={src} poster={poster} muted playsInline preload="metadata" style={{ objectPosition: `center ${shown}%` }} />
        ) : (
          <img src={src} alt="" draggable={false} style={{ objectPosition: `center ${shown}%` }} />
        )}
        <div className="adm-hero-bar">
          <Button
            disabled={fitted && !mode}
            onClick={() => {
              setLive(null);
              setMode((on) => !on);
            }}
          >
            {mode ? "Done" : "Reposition"}
          </Button>
        </div>
        {mode ? <span className="adm-hero-hint">Drag image to reposition</span> : null}
      </div>
      {fitted ? <p className="adm-hero-note">This image already fits the header from top to bottom.</p> : null}
    </div>
  );
}

function HeroEditor({
  story,
  patch,
  kit,
  project,
}: {
  story: Story;
  patch: StoryPatch;
  kit: EditorKit;
  project?: string;
}) {
  const [link, setLink] = useState("");
  const linkOk = Boolean(embedSrc(link));
  const hero = story.hero;

  return (
    <Group
      title="Hero"
      footer="The wide image or video at the top. Reposition drags it inside the frame, the same way a Notion cover does."
    >
      {hero ? (
        <>
          {hero.type !== "embed" ? (
            <HeroReposition
              src={hero.src}
              poster={hero.type === "video" ? hero.poster : undefined}
              kind={hero.type}
              focus={hero.focus ?? 50}
              onFocus={(focus) =>
                patch((s) => (s.hero && s.hero.type !== "embed" ? { ...s, hero: withHeroFocus(s.hero, focus) } : s))
              }
            />
          ) : null}
          <div className="adm-row adm-media-row">
            <Thumb src={hero.type === "embed" ? undefined : hero.src} kind={hero.type} />
            <div className="adm-media-fields">
              <span className="adm-media-type">
                {hero.type === "image" ? "Image" : hero.type === "video" ? "Video" : "Video link"}
                {hero.type === "embed" ? ` · ${hero.url}` : ""}
              </span>
              <TextField
                ariaLabel="Hero description"
                value={hero.alt}
                invalid={!hero.alt.trim()}
                placeholder="Description (required, for screen readers)"
                wide
                onChange={(v) =>
                  patch((s) => (s.hero ? { ...s, hero: { ...s.hero, alt: v } } : s))
                }
              />
            </div>
            <Button variant="plain" onClick={() => patch((s) => ({ ...s, hero: undefined }))}>
              Remove
            </Button>
          </div>
        </>
      ) : (
        <div className="adm-row adm-media-add">
          <UploadButton
            label="Upload Image or Video…"
            purpose="media"
            accept={MEDIA_ACCEPT}
            project={project}
            onError={(msg) => kit.notify(msg, "error")}
            onUploaded={(r) =>
              patch((s) => ({
                ...s,
                hero:
                  r.type === "video"
                    ? { type: "video", src: r.src, alt: "" }
                    : { type: "image", src: r.src, alt: "" },
              }))
            }
          />
          <form
            className="adm-inline adm-linkform"
            onSubmit={(e) => {
              e.preventDefault();
              if (!linkOk) return;
              patch((s) => ({ ...s, hero: { type: "embed", url: link.trim(), alt: "" } }));
              setLink("");
            }}
          >
            <TextField
              type="url"
              ariaLabel="Hero video link"
              value={link}
              placeholder="YouTube, Vimeo or Cloudflare Stream link"
              wide
              invalid={Boolean(link) && !linkOk}
              onChange={setLink}
            />
            <Button type="submit" disabled={!linkOk}>
              Add Link
            </Button>
          </form>
        </div>
      )}
    </Group>
  );
}

function BlocksEditor({
  story,
  patch,
  kit,
  project,
}: {
  story: Story;
  patch: StoryPatch;
  kit: EditorKit;
  project?: string;
}) {
  const blocks = story.blocks;
  const setBlocks = (fn: (blocks: StoryBlock[]) => StoryBlock[]) =>
    patch((s) => ({ ...s, blocks: fn(s.blocks) }));

  return (
    <Group
      title="Rows"
      footer={
        <Button
          variant="plain"
          onClick={() =>
            setBlocks((list) => [
              ...list,
              { title: "", body: "", imageSide: list.length % 2 === 0 ? "right" : "left" },
            ])
          }
        >
          + Add Row
        </Button>
      }
    >
      {blocks.length === 0 ? (
        <p className="adm-empty">No rows yet. Each row is a title, a paragraph, and an image.</p>
      ) : null}
      {blocks.map((b, i) => (
        <div className="adm-subgroup" key={i}>
          <div className="adm-subgroup-head">
            <span>Row {i + 1}</span>
            <ListControls
              index={i}
              count={blocks.length}
              name={b.title || `row ${i + 1}`}
              onMove={(d) => setBlocks((list) => moveItem(list, i, d))}
              onRemove={() =>
                kit.confirm({
                  title: `Delete “${b.title || `row ${i + 1}`}”?`,
                  message: "It’s removed from this content panel. You can bring it back by restoring an earlier version.",
                  confirmLabel: "Delete",
                  destructive: true,
                  onConfirm: () => setBlocks((list) => removeAt(list, i)),
                })
              }
            />
          </div>
          <Row label="Title">
            {(id) => (
              <TextField
                id={id}
                value={b.title}
                placeholder="Title"
                onChange={(v) => setBlocks((list) => replaceAt(list, i, { ...list[i], title: v }))}
              />
            )}
          </Row>
          <Row
            label="Text"
            stacked
            hint="Markdown: ## smaller heading, **bold**, *italic*, `code`, [label](https://…), - bullets, 1. numbers."
          >
            {(id) => (
              <TextArea
                id={id}
                value={b.body}
                placeholder="A short paragraph."
                onChange={(v) => setBlocks((list) => replaceAt(list, i, { ...list[i], body: v }))}
              />
            )}
          </Row>
          <Row label="Image side">
            {(id) => (
              <Select
                id={id}
                value={b.imageSide}
                options={SIDES}
                onChange={(v) => setBlocks((list) => replaceAt(list, i, { ...list[i], imageSide: v }))}
              />
            )}
          </Row>
          <Row label="Image">
            <div className="adm-inline">
              {b.image ? <Thumb src={b.image.src} kind="image" /> : null}
              <UploadButton
                label={b.image ? "Replace…" : "Choose Image…"}
                purpose="image"
                accept={IMAGE_ACCEPT}
                project={project}
                onError={(m) => kit.notify(m, "error")}
                onUploaded={(r) =>
                  setBlocks((list) =>
                    replaceAt(list, i, { ...list[i], image: { src: r.src, alt: list[i].image?.alt ?? "" } }),
                  )
                }
              />
              {b.image ? (
                <Button
                  variant="plain"
                  onClick={() => setBlocks((list) => replaceAt(list, i, { ...list[i], image: undefined }))}
                >
                  Remove
                </Button>
              ) : null}
            </div>
          </Row>
          {b.image ? (
            <Row label="Image description" error={required(b.image.alt)}>
              {(id) => (
                <TextField
                  id={id}
                  value={b.image!.alt}
                  invalid={!b.image!.alt.trim()}
                  placeholder="What the image shows"
                  onChange={(v) =>
                    setBlocks((list) =>
                      replaceAt(list, i, {
                        ...list[i],
                        image: list[i].image ? { ...list[i].image!, alt: v } : undefined,
                      }),
                    )
                  }
                />
              )}
            </Row>
          ) : null}
        </div>
      ))}
    </Group>
  );
}

function InfoEditor({ panel, set }: { panel: Panel; set: Setter }) {
  const rows = panel.info;
  return (
    <Group
      title="Information"
      footer={
        <Button variant="plain" onClick={() => set("info", [...rows, { label: "", value: "" }])}>
          + Add Row
        </Button>
      }
    >
      {rows.length === 0 ? <p className="adm-empty">No rows. The Information section is hidden.</p> : null}
      {rows.map((r, i) => (
        <div className="adm-row adm-listrow" key={i}>
          <TextField
            ariaLabel={`Row ${i + 1} label`}
            value={r.label}
            placeholder="Label"
            onChange={(v) => set("info", replaceAt(rows, i, { ...r, label: v }))}
          />
          <TextField
            ariaLabel={`Row ${i + 1} value`}
            value={r.value}
            placeholder="Value"
            wide
            onChange={(v) => set("info", replaceAt(rows, i, { ...r, value: v }))}
          />
          <ListControls
            index={i}
            count={rows.length}
            name={`row ${r.label || i + 1}`}
            onMove={(d) => set("info", moveItem(rows, i, d))}
            onRemove={() => set("info", removeAt(rows, i))}
          />
        </div>
      ))}
    </Group>
  );
}

const TARGETS: { value: LinkTarget; label: string }[] = [
  { value: "email", label: "Email (from Profile)" },
  { value: "linkedin", label: "LinkedIn (from Profile)" },
  { value: "cv", label: "CV download (from Profile)" },
  { value: "url", label: "Web Address…" },
];

function ButtonsEditor({ panel, set, note }: { panel: Panel; set: Setter; note?: string }) {
  const list = panel.actions;
  return (
    <Group
      title="Buttons"
      footer={
        <>
          <Button
            variant="plain"
            onClick={() =>
              set("actions", [
                ...list,
                { label: "", target: "url", url: "https://", primary: list.length === 0 },
              ])
            }
          >
            + Add Button
          </Button>
          <span className="adm-footnote">{note ?? "The default button is blue. Use one per item."}</span>
        </>
      }
    >
      {list.length === 0 ? <p className="adm-empty">No buttons.</p> : null}
      {list.map((a, i) => (
        <div className="adm-subgroup" key={i}>
          <div className="adm-subgroup-head">
            <span>Button {i + 1}</span>
            <ListControls
              index={i}
              count={list.length}
              name={`button ${a.label || i + 1}`}
              onMove={(d) => set("actions", moveItem(list, i, d))}
              onRemove={() => set("actions", removeAt(list, i))}
            />
          </div>
          <Row label="Label" error={a.label.trim() ? null : "Required."}>
            {(id) => (
              <TextField
                id={id}
                value={a.label}
                invalid={!a.label.trim()}
                placeholder="Play on itch.io"
                onChange={(v) => set("actions", replaceAt(list, i, { ...a, label: v }))}
              />
            )}
          </Row>
          <Row label="Opens">
            {(id) => (
              <Select
                id={id}
                value={a.target}
                options={TARGETS}
                onChange={(v) =>
                  set("actions", replaceAt(list, i, { ...a, target: v, url: v === "url" ? (a.url ?? "https://") : undefined }))
                }
              />
            )}
          </Row>
          {a.target === "url" ? (
            <Row label="Web address" error={isHttpUrl(a.url) ? null : "Enter a full address starting with https://"}>
              {(id) => (
                <TextField
                  id={id}
                  type="url"
                  value={a.url ?? ""}
                  invalid={!isHttpUrl(a.url)}
                  onChange={(v) => set("actions", replaceAt(list, i, { ...a, url: v }))}
                />
              )}
            </Row>
          ) : null}
          <Row label="Default button" hint="Blue fill.">
            {(id) => (
              <Toggle
                id={id}
                checked={a.primary}
                onChange={(v) =>
                  set(
                    "actions",
                    list.map((x, j) => (j === i ? { ...x, primary: v } : v ? { ...x, primary: false } : x)),
                  )
                }
              />
            )}
          </Row>
        </div>
      ))}
    </Group>
  );
}

function MediaEditor({
  panel,
  set,
  kit,
  project,
}: {
  panel: Panel;
  set: Setter;
  kit: EditorKit;
  project?: string;
}) {
  const list = panel.media;
  const [link, setLink] = useState("");
  const linkOk = Boolean(embedSrc(link));

  const update = (i: number, patch: Partial<MediaItem>) =>
    set("media", replaceAt(list, i, { ...list[i], ...patch } as MediaItem));

  return (
    <Group
      title="Media"
      footer={
        <span className="adm-footnote">
          Shown in the scrolling column beside the preview pane. Images are resized to 2000 px and
          saved as WebP. Videos: MP4 or WebM, up to 25 MB. Larger videos: add a link instead.
        </span>
      }
    >
      {list.length === 0 ? (
        <p className="adm-empty">No images or videos. The media column is hidden for this item.</p>
      ) : null}
      {list.map((m, i) => (
        <div className="adm-media-row" key={`${i}:${m.type === "embed" ? m.url : m.src}`}>
          <Thumb src={m.type === "embed" ? undefined : m.src} kind={m.type} />
          <div className="adm-media-fields">
            <span className="adm-media-type">
              {m.type === "image" ? "Image" : m.type === "video" ? "Video" : "Video link"}
              {m.type === "embed" ? ` · ${m.url}` : ""}
            </span>
            <TextField
              ariaLabel={`Media ${i + 1} description`}
              value={m.alt}
              invalid={!m.alt.trim()}
              placeholder="Description (required, for screen readers)"
              wide
              onChange={(v) => update(i, { alt: v })}
            />
            <TextField
              ariaLabel={`Media ${i + 1} caption`}
              value={m.caption ?? ""}
              placeholder="Caption (optional)"
              wide
              onChange={(v) => update(i, { caption: v || undefined })}
            />
          </div>
          <ListControls
            index={i}
            count={list.length}
            name={m.caption || `media item ${i + 1}`}
            onMove={(d) => set("media", moveItem(list, i, d))}
            onRemove={() =>
              kit.confirm({
                title: `Delete “${m.caption || `media item ${i + 1}`}”?`,
                message: "It’s removed from this item’s media column. You can bring it back by restoring an earlier version.",
                confirmLabel: "Delete",
                destructive: true,
                onConfirm: () => set("media", removeAt(list, i)),
              })
            }
          />
        </div>
      ))}
      <div className="adm-row adm-media-add">
        <UploadButton
          label="Upload Image or Video…"
          purpose="media"
          accept={MEDIA_ACCEPT}
          project={project}
          onError={(msg) => kit.notify(msg, "error")}
          onUploaded={(r, file) => {
            const alt = "";
            const caption = file.name.replace(/\.[^.]+$/, "");
            set("media", [
              ...list,
              r.type === "video"
                ? { type: "video", src: r.src, alt, caption }
                : { type: "image", src: r.src, alt, caption },
            ]);
            if (r.originalBytes && r.originalBytes > r.bytes * 1.5) {
              kit.notify(
                `Resized from ${(r.originalBytes / 1048576).toFixed(1)} MB to ${(r.bytes / 1048576).toFixed(1)} MB. Add a description before publishing.`,
                "info",
              );
            }
          }}
        />
        <form
          className="adm-inline adm-linkform"
          onSubmit={(e) => {
            e.preventDefault();
            if (!linkOk) return;
            set("media", [...list, { type: "embed", url: link.trim(), alt: "" }]);
            setLink("");
          }}
        >
          <TextField
            type="url"
            ariaLabel="Video link"
            value={link}
            placeholder="YouTube, Vimeo or Cloudflare Stream link"
            wide
            invalid={Boolean(link) && !linkOk}
            onChange={setLink}
          />
          <Button type="submit" disabled={!linkOk}>
            Add Link
          </Button>
        </form>
      </div>
    </Group>
  );
}

const BG_MODES: { value: Background["mode"]; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "color", label: "Color" },
  { value: "gradient", label: "Gradient" },
  { value: "image", label: "Image" },
];

function BackgroundEditor({
  panel,
  set,
  kit,
  project,
}: {
  panel: Panel;
  set: Setter;
  kit: EditorKit;
  project?: string;
}) {
  const bg = panel.background;
  const change = (mode: Background["mode"]) => {
    if (mode === bg.mode) return;
    if (mode === "color") set("background", { mode, color: "#1d2b3a" });
    else if (mode === "gradient") set("background", { mode, from: "#1f4a78", to: "#132436", angle: 180 });
    else if (mode === "image") set("background", { mode, src: "" });
    else set("background", { mode: "default" });
  };
  return (
    <Group title="Media Background" footer="Behind the media column. Only visible when this item has media.">
      <Row label="Style">
        {(id) => <Select id={id} value={bg.mode} options={BG_MODES} onChange={change} />}
      </Row>
      {bg.mode === "color" ? (
        <Row label="Color">
          {(id) => <ColorWell id={id} value={bg.color} onChange={(v) => set("background", { ...bg, color: v })} />}
        </Row>
      ) : null}
      {bg.mode === "gradient" ? (
        <>
          <Row label="Start color">
            {(id) => <ColorWell id={id} value={bg.from} onChange={(v) => set("background", { ...bg, from: v })} />}
          </Row>
          <Row label="End color">
            {(id) => <ColorWell id={id} value={bg.to} onChange={(v) => set("background", { ...bg, to: v })} />}
          </Row>
          <Row label="Angle">
            {(id) => (
              <span className="adm-inline">
                <input
                  id={id}
                  className="adm-slider"
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={bg.angle}
                  onChange={(e) => set("background", { ...bg, angle: Number(e.target.value) })}
                />
                <span className="adm-mono">{bg.angle}°</span>
              </span>
            )}
          </Row>
        </>
      ) : null}
      {bg.mode === "image" ? (
        <Row label="Image" error={bg.src ? null : "Choose an image."}>
          <div className="adm-inline">
            {bg.src ? <Thumb src={bg.src} kind="image" /> : null}
            <UploadButton
              label={bg.src ? "Replace…" : "Choose Image…"}
              purpose="image"
              accept={IMAGE_ACCEPT}
              project={project}
              onError={(m) => kit.notify(m, "error")}
              onUploaded={(r) => set("background", { mode: "image", src: r.src })}
            />
          </div>
        </Row>
      ) : null}
      <Row label="Preview">
        <span className="adm-swatch" style={{ background: backgroundCss(bg) }} aria-hidden="true" />
      </Row>
    </Group>
  );
}

function ListControls({
  index,
  count,
  name,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  name: string;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <span className="adm-listcontrols">
      <IconButton icon="up" label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)} />
      <IconButton icon="down" label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(1)} />
      <IconButton icon="minus" label={`Remove ${name}`} onClick={onRemove} />
    </span>
  );
}

/* ================= Item (folder / page / link) ================= */

const TYPE_LABEL: Record<NodeType, string> = { folder: "Folder", page: "Page", link: "Link" };

function IconField({
  node,
  onNodeChange,
  onError,
}: {
  node: TreeNode;
  onNodeChange: (patch: Partial<TreeNode>) => void;
  onError: (message: string) => void;
}) {
  const project = mediaSlug(node.id);
  const stored = iconGlyph(node.icon);
  const hasImage = Boolean(node.icon && "src" in node.icon && node.icon.src);
  const [draft, setDraft] = useState(stored);
  useEffect(() => setDraft(stored), [stored]);
  const error = glyphProblem(draft);

  return (
    <>
      <Row label="Icon" hint="PNG, WebP or SVG with a transparent background looks best. Square, at least 256 px.">
        <div className="adm-inline">
          <span className="adm-iconwell" aria-hidden="true">
            {node.icon || node.type === "folder" ? (
              <ItemIcon icon={node.icon} className="adm-iconwell-mark" />
            ) : (
              <span className="adm-iconwell-dot" />
            )}
          </span>
          <UploadButton
            label={hasImage ? "Replace…" : "Choose Icon…"}
            purpose="icon"
            accept={ICON_ACCEPT}
            project={project}
            onError={onError}
            onUploaded={(r) => onNodeChange({ icon: { src: r.src } })}
          />
          {node.icon ? (
            <Button variant="plain" onClick={() => onNodeChange({ icon: undefined })}>
              Use Default
            </Button>
          ) : null}
        </div>
      </Row>
      <Row
        label="Emoji or SF Symbol"
        error={error}
        hint="Paste one emoji or symbol, such as 🎮 or ★. If a pasted SF Symbol shows as an empty box, export it as an image and use Choose Icon."
      >
        {(id) => (
          <TextField
            id={id}
            value={draft}
            invalid={Boolean(error)}
            placeholder="🎮"
            ariaLabel="Emoji or SF Symbol"
            onChange={(v) => {
              setDraft(v);
              const next = v.trim();
              if (!next) {
                if (stored) onNodeChange({ icon: undefined });
                return;
              }
              if (glyphProblem(next)) return;
              onNodeChange({ icon: { glyph: next } });
            }}
          />
        )}
      </Row>
    </>
  );
}

export function ItemEditor({
  content,
  node,
  focusName,
  onNodeChange,
  onPanelChange,
  onMove,
  onRelocate,
  onAddChild,
  onDelete,
  kit,
}: {
  content: SiteContent;
  node: TreeNode;
  focusName: boolean;
  onNodeChange: (patch: Partial<TreeNode>) => void;
  onPanelChange: (fn: (p: Panel) => Panel) => void;
  onMove: (d: -1 | 1) => void;
  onRelocate: (parentId: string | null) => void;
  onAddChild: (type: NodeType) => void;
  onDelete: () => void;
  kit: EditorKit;
}) {
  const parentId = findParentId(content.tree, node.id) ?? null;
  const pos = siblingPosition(content.tree, node.id);
  const locations = [
    { value: "__top", label: "Top Level" },
    ...folderPaths(content.tree)
      .filter((f) => !isInside(node, f.id))
      .map((f) => ({ value: f.id, label: f.label })),
  ];
  const kids = node.children.length;
  const lower = TYPE_LABEL[node.type].toLowerCase();
  const project = mediaSlug(node.id);

  return (
    <>
      <Group title="General">
        <Row label="Name" error={node.name.trim() ? null : "Required."}>
          {(id) => (
            <TextField
              id={id}
              value={node.name}
              autoFocus={focusName}
              invalid={!node.name.trim()}
              onChange={(v) => onNodeChange({ name: v })}
            />
          )}
        </Row>
        <Row
          label="Type"
          hint={kids ? "Folders that contain items can’t change type." : "Folders hold items; pages and links don’t."}
        >
          {(id) => (
            <Select
              id={id}
              value={node.type}
              options={(["folder", "page", "link"] as NodeType[]).map((t) => ({
                value: t,
                label: TYPE_LABEL[t],
                disabled: kids > 0 && t !== "folder",
              }))}
              onChange={(t) =>
                onNodeChange({ type: t, url: t === "link" ? (node.url ?? "https://") : undefined })
              }
            />
          )}
        </Row>
        <IconField node={node} onNodeChange={onNodeChange} onError={(m) => kit.notify(m, "error")} />
        {node.type === "link" ? (
          <Row
            label="Web address"
            hint="Opens in a new tab when clicked in the tree."
            error={isHttpUrl(node.url) ? null : "Enter a full address starting with https://"}
          >
            {(id) => (
              <TextField
                id={id}
                type="url"
                value={node.url ?? ""}
                invalid={!isHttpUrl(node.url)}
                onChange={(v) => onNodeChange({ url: v })}
              />
            )}
          </Row>
        ) : null}
        <Row label="Location">
          {(id) => (
            <Select
              id={id}
              value={parentId ?? "__top"}
              options={locations}
              onChange={(v) => onRelocate(v === "__top" ? null : v)}
            />
          )}
        </Row>
        <Row label="Order" hint={pos ? `${pos.index + 1} of ${pos.count}` : undefined}>
          <span className="adm-inline">
            <Button disabled={!pos || pos.index === 0} onClick={() => onMove(-1)}>
              Move Up
            </Button>
            <Button disabled={!pos || pos.index === pos.count - 1} onClick={() => onMove(1)}>
              Move Down
            </Button>
          </span>
        </Row>
      </Group>

      {node.type === "folder" ? (
        <Group title="Contents" footer={kids ? `${kids} item${kids === 1 ? "" : "s"} inside.` : "Empty folder."}>
          <Row label="Add inside this folder">
            <span className="adm-inline">
              <Button onClick={() => onAddChild("folder")}>New Folder</Button>
              <Button onClick={() => onAddChild("page")}>New Page</Button>
              <Button onClick={() => onAddChild("link")}>New Link</Button>
            </span>
          </Row>
        </Group>
      ) : null}

      <PanelEditor panel={node.panel} onChange={onPanelChange} kit={kit} project={project} />

      <Group>
        <Row label={`Delete this ${lower}`} hint="Asks for confirmation. Earlier versions can bring it back.">
          <Button
            variant="danger-plain"
            onClick={() => {
              const below = countDescendants(node);
              kit.confirm({
                title: `Delete “${node.name || "Untitled"}”?`,
                message: (
                  <p>
                    {below
                      ? `This also deletes the ${below} item${below === 1 ? "" : "s"} inside it. `
                      : ""}
                    The change goes into your draft. It reaches the live site only when you publish, and
                    you can restore an earlier version from Version History.
                  </p>
                ),
                confirmLabel: "Delete",
                destructive: true,
                onConfirm: onDelete,
              });
            }}
          >
            Delete {TYPE_LABEL[node.type]}…
          </Button>
        </Row>
      </Group>
    </>
  );
}

/* ================= Profile ================= */

export function ProfileEditor({
  content,
  onProfileChange,
  onRootChange,
  kit,
}: {
  content: SiteContent;
  onProfileChange: (patch: Partial<Profile>) => void;
  onRootChange: (fn: (p: Panel) => Panel) => void;
  kit: EditorKit;
}) {
  const p = content.profile;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email);
  return (
    <>
      <Group
        title="Profile"
        footer="Your name is on the opening screen. Once the folder opens, the tagline sits under it in italic."
      >
        <Row label="Name" error={p.name.trim() ? null : "Required."}>
          {(id) => <TextField id={id} value={p.name} invalid={!p.name.trim()} onChange={(v) => onProfileChange({ name: v })} />}
        </Row>
        <Row label="Tagline">
          {(id) => <TextField id={id} value={p.tagline} placeholder="Product, Games, Operations" onChange={(v) => onProfileChange({ tagline: v })} />}
        </Row>
      </Group>

      <Group title="Contact" footer="Buttons set to Email, LinkedIn or CV use these automatically.">
        <Row label="Email" error={emailOk ? null : "Enter a valid email address."}>
          {(id) => <TextField id={id} type="email" value={p.email} invalid={!emailOk} onChange={(v) => onProfileChange({ email: v })} />}
        </Row>
        <Row label="LinkedIn" error={isHttpUrl(p.linkedin) ? null : "Enter a full address starting with https://"}>
          {(id) => <TextField id={id} type="url" value={p.linkedin} invalid={!isHttpUrl(p.linkedin)} onChange={(v) => onProfileChange({ linkedin: v })} />}
        </Row>
        <Row label="CV" hint={p.cv}>
          <span className="adm-inline">
            <a className="adm-button is-plain" href={p.cv} target="_blank" rel="noreferrer">
              Open
            </a>
            <UploadButton
              label="Replace PDF…"
              purpose="pdf"
              accept="application/pdf"
              onError={(m) => kit.notify(m, "error")}
              onUploaded={(r) => onProfileChange({ cv: r.src })}
            />
          </span>
        </Row>
      </Group>

      <h2 className="adm-section-heading">Root Folder</h2>
      <p className="adm-section-sub">What the preview pane shows when the big folder itself is selected.</p>
      <PanelEditor panel={content.root} onChange={onRootChange} kit={kit} />
    </>
  );
}

/* ================= Versions ================= */

export function VersionsPane({
  versions,
  hasDraft,
  onRestore,
}: {
  versions: VersionMeta[];
  hasDraft: boolean;
  onRestore: (v: VersionMeta) => void;
}) {
  return (
    <Group
      title="Published Versions"
      footer="Restoring copies a version into your draft. The live site doesn’t change until you publish."
    >
      {hasDraft ? (
        <div className="adm-row adm-version is-draft">
          <div>
            <strong>Current draft</strong>
            <p className="adm-hint">Unpublished changes</p>
          </div>
          <a className="adm-button is-default" href="/admin/preview" target="_blank" rel="noreferrer">
            Preview
          </a>
        </div>
      ) : null}
      {versions.map((v, i) => (
        <div className="adm-row adm-version" key={v.id}>
          <div>
            <strong>
              {formatDate(v.publishedAt)}
              {i === 0 ? <span className="adm-badge">Live</span> : null}
            </strong>
            <p className="adm-hint">{v.note || "No description"}</p>
          </div>
          <span className="adm-inline">
            <a
              className="adm-button is-plain"
              href={`/admin/preview?version=${encodeURIComponent(v.id)}`}
              target="_blank"
              rel="noreferrer"
            >
              Preview
            </a>
            <Button onClick={() => onRestore(v)}>Restore…</Button>
          </span>
        </div>
      ))}
    </Group>
  );
}
