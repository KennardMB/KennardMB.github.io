"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError, api, formatDate } from "@/lib/admin/client";
import {
  insertNode,
  newNode,
  relocateNode,
  removeNode,
  shiftNode,
  updateNode,
  updatePanel,
} from "@/lib/admin/tree-ops";
import { findNode, findParentId } from "@/lib/content/helpers";
import type { NodeType, Panel, SiteContent, TreeNode, VersionMeta } from "@/lib/content/types";
import { publishIssues, type Issue } from "@/lib/content/validate";
import { Button, ConfirmDialog, Dialog, AppIcon, type ConfirmRequest } from "./controls";
import { ItemEditor, ProfileEditor, VersionsPane, type EditorKit } from "./editors";

type Selection = "profile" | "versions" | string;
type SaveState = "idle" | "pending" | "saving" | "saved" | "error" | "published";

const AUTOSAVE_MS = 700;

export function AdminApp({
  initialContent,
  initialHasDraft,
  initialVersions,
}: {
  initialContent: SiteContent;
  initialHasDraft: boolean;
  initialVersions: VersionMeta[];
}) {
  const [content, setContent] = useState(initialContent);
  const [hasDraft, setHasDraft] = useState(initialHasDraft);
  const [versions, setVersions] = useState(initialVersions);
  const [selection, setSelection] = useState<Selection>("profile");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(initialContent.tree.map((n) => n.id)));
  const [query, setQuery] = useState("");
  const [focusNameId, setFocusNameId] = useState<string | null>(null);

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [edits, setEdits] = useState(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "error" | "info" } | null>(null);

  const issues = useMemo(() => publishIssues(content), [content]);
  const issueWhere = useMemo(() => new Set(issues.map((i) => i.where)), [issues]);

  /* ---------- Saving ---------- */

  /** Saves in order, one at a time, so a slow request can't overwrite a newer one. */
  const save = (snapshot: SiteContent) => {
    setSaveState("saving");
    const run = queue.current.then(async () => {
      try {
        await api.saveDraft(snapshot);
        setHasDraft(true);
        setSaveError(null);
        setSaveState("saved");
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : "Couldn’t save.");
        setSaveState("error");
        throw e;
      }
    });
    queue.current = run.catch(() => {});
    return run;
  };

  // Autosave shortly after the last edit.
  useEffect(() => {
    if (!edits) return;
    const t = setTimeout(() => void save(content).catch(() => {}), AUTOSAVE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- save is stable in behaviour; re-run only on edits
  }, [edits]);

  // Warn before leaving with an unsaved edit.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (saveState === "pending" || saveState === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState]);

  /** Every edit goes through here. */
  const edit = (fn: (c: SiteContent) => SiteContent) => {
    setContent(fn);
    setEdits((n) => n + 1);
    setSaveState("pending");
  };

  /** Writes any pending edit now (before preview or publish). */
  const flush = async () => {
    if (saveState === "pending" || saveState === "error") {
      setEdits(0);
      await save(content);
    }
    await queue.current;
  };

  const notify = (message: string, tone: "error" | "info" = "info") => setToast({ message, tone });
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.tone === "error" ? 8000 : 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const kit: EditorKit = { confirm: setConfirmReq, notify };

  /* ---------- Tree actions ---------- */

  const selectedNode = selection !== "profile" && selection !== "versions" ? findNode(content.tree, selection) : null;

  const addNode = (type: NodeType, parentId: string | null) => {
    const node = newNode(content, type);
    edit((c) => ({ ...c, tree: insertNode(c.tree, parentId, node) }));
    if (parentId) setExpanded((s) => new Set(s).add(parentId));
    setSelection(node.id);
    setFocusNameId(node.id);
  };

  /** Finder's “New Folder”: inside the selected folder, beside a selected page, else at the top. */
  const addFromSidebar = (type: NodeType) => {
    if (!selectedNode) return addNode(type, null);
    if (selectedNode.type === "folder") return addNode(type, selectedNode.id);
    addNode(type, findParentId(content.tree, selectedNode.id) ?? null);
  };

  const deleteNode = (node: TreeNode) => {
    const parent = findParentId(content.tree, node.id) ?? null;
    edit((c) => ({ ...c, tree: removeNode(c.tree, node.id) }));
    setSelection(parent ?? "profile");
  };

  const onPanel = (id: string) => (fn: (p: Panel) => Panel) => edit((c) => updatePanel(c, id, fn));

  /* ---------- Draft, publish, history ---------- */

  const openPreview = async () => {
    const w = window.open("", "_blank");
    await flush().catch(() => {});
    if (w) w.location.href = "/admin/preview";
  };

  const discard = () =>
    setConfirmReq({
      title: "Discard all unpublished changes?",
      message: "Your draft is deleted and the editor goes back to what’s live. This can’t be undone.",
      confirmLabel: "Discard Draft",
      destructive: true,
      onConfirm: async () => {
        try {
          await queue.current;
          const res = await api.discardDraft();
          setContent(res.content);
          setEdits(0);
          setHasDraft(false);
          setSaveState("idle");
          if (selection !== "profile" && selection !== "versions" && !findNode(res.content.tree, selection)) {
            setSelection("profile");
          }
          notify("Draft discarded.");
        } catch (e) {
          notify(e instanceof Error ? e.message : "Couldn’t discard.", "error");
        }
      },
    });

  const restore = (v: VersionMeta) =>
    setConfirmReq({
      title: `Restore the version from ${formatDate(v.publishedAt)}?`,
      message: (
        <p>
          It replaces your current draft{hasDraft ? ", including unpublished changes" : ""}. The live site
          doesn’t change until you publish.
        </p>
      ),
      confirmLabel: "Restore",
      onConfirm: async () => {
        try {
          await queue.current;
          const res = await api.restore(v.id);
          setContent(res.content);
          setEdits(0);
          setHasDraft(true);
          setSaveState("saved");
          notify("Version restored into your draft. Publish to make it live.");
        } catch (e) {
          notify(e instanceof Error ? e.message : "Couldn’t restore.", "error");
        }
      },
    });

  const canPublish = hasDraft || saveState === "pending" || saveState === "saving";

  /* ---------- Render ---------- */

  const title =
    selection === "profile" ? "Profile" : selection === "versions" ? "Version History" : selectedNode?.name || "Untitled";

  return (
    <div className="adm">
      <Sidebar
        content={content}
        selection={selection}
        expanded={expanded}
        query={query}
        issueWhere={issueWhere}
        versionsCount={versions.length}
        onQuery={setQuery}
        onSelect={(s) => {
          setSelection(s);
          setFocusNameId(null);
        }}
        onToggle={(id) =>
          setExpanded((s) => {
            const n = new Set(s);
            if (n.has(id)) n.delete(id);
            else n.add(id);
            return n;
          })
        }
        onAdd={addFromSidebar}
      />

      <div className="adm-main">
        <header className="adm-toolbar">
          <h1>{title}</h1>
          <SaveStatus state={saveState} hasDraft={hasDraft} error={saveError} />
          <div className="adm-toolbar-actions">
            <a className="adm-button is-plain" href="/" target="_blank" rel="noreferrer">
              View Live Site
            </a>
            <Button onClick={openPreview}>Preview Draft</Button>
            <Button disabled={!hasDraft} onClick={discard}>
              Discard…
            </Button>
            <Button variant="primary" disabled={!canPublish} onClick={() => setPublishOpen(true)}>
              Publish…
            </Button>
          </div>
        </header>

        <div className="adm-scroll">
          <div className="adm-content">
            {selection === "profile" ? (
              <ProfileEditor
                content={content}
                kit={kit}
                onProfileChange={(patch) => edit((c) => ({ ...c, profile: { ...c.profile, ...patch } }))}
                onRootChange={onPanel("root")}
              />
            ) : selection === "versions" ? (
              <VersionsPane versions={versions} hasDraft={hasDraft} onRestore={restore} />
            ) : selectedNode ? (
              <ItemEditor
                key={selectedNode.id}
                content={content}
                node={selectedNode}
                focusName={focusNameId === selectedNode.id}
                kit={kit}
                onNodeChange={(patch) =>
                  edit((c) => ({ ...c, tree: updateNode(c.tree, selectedNode.id, (n) => ({ ...n, ...patch })) }))
                }
                onPanelChange={onPanel(selectedNode.id)}
                onMove={(d) => edit((c) => ({ ...c, tree: shiftNode(c.tree, selectedNode.id, d) }))}
                onRelocate={(parentId) => {
                  edit((c) => ({ ...c, tree: relocateNode(c.tree, selectedNode.id, parentId) }));
                  if (parentId) setExpanded((s) => new Set(s).add(parentId));
                }}
                onAddChild={(type) => addNode(type, selectedNode.id)}
                onDelete={() => deleteNode(selectedNode)}
              />
            ) : (
              <p className="adm-empty">This item no longer exists.</p>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog request={confirmReq} onClose={() => setConfirmReq(null)} />

      <PublishSheet
        open={publishOpen}
        issues={issues}
        onClose={() => setPublishOpen(false)}
        onGo={(where) => {
          setSelection(where);
          setPublishOpen(false);
        }}
        onPublish={async (note) => {
          await flush();
          const res = await api.publish(note);
          setVersions(res.versions);
          setHasDraft(false);
          setSaveState("published");
          setPublishOpen(false);
          notify("Published. The live site now shows these changes.");
        }}
      />

      {toast ? (
        <div className={`adm-toast is-${toast.tone}`} role={toast.tone === "error" ? "alert" : "status"}>
          {toast.message}
          <button type="button" aria-label="Dismiss" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Toolbar status ---------- */

function SaveStatus({ state, hasDraft, error }: { state: SaveState; hasDraft: boolean; error: string | null }) {
  let text: string;
  let tone = "";
  if (state === "error") {
    text = `Not saved: ${error}`;
    tone = "is-error";
  } else if (state === "pending" || state === "saving") {
    text = "Saving draft…";
  } else if (state === "published") {
    text = "Published";
    tone = "is-live";
  } else if (hasDraft) {
    text = "Draft saved · Not published";
    tone = "is-draft";
  } else {
    text = "No unpublished changes";
    tone = "is-live";
  }
  return (
    <p className={`adm-status ${tone}`} role="status" aria-live="polite">
      <span className="adm-status-dot" aria-hidden="true" />
      {text}
    </p>
  );
}

/* ---------- Publish sheet ---------- */

function PublishSheet({
  open,
  issues,
  onClose,
  onGo,
  onPublish,
}: {
  open: boolean;
  issues: Issue[];
  onClose: () => void;
  onGo: (where: string) => void;
  onPublish: (note: string) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverIssues, setServerIssues] = useState<Issue[]>([]);
  const shown = issues.length ? issues : serverIssues;

  return (
    <Dialog open={open} onClose={onClose} labelledBy="adm-publish-title" wide>
      <form
        className="adm-alert is-left"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await onPublish(note);
            setNote("");
            setServerIssues([]);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Couldn’t publish.");
            if (err instanceof ApiError) setServerIssues(err.issues);
          } finally {
            setBusy(false);
          }
        }}
      >
        <AppIcon />
        <h2 id="adm-publish-title">{shown.length ? "Fix these before publishing" : "Publish your draft?"}</h2>
        {shown.length ? (
          <ul className="adm-issues">
            {shown.map((iss, i) => (
              <li key={i}>
                <button type="button" onClick={() => onGo(iss.where)}>
                  <strong>{iss.label}</strong>
                  <span>{iss.message}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p className="adm-alert-message">
              The live site is updated with everything in your draft, and this version is added to Version
              History so you can go back to it.
            </p>
            <label className="adm-alert-field">
              <span>Description (optional)</span>
              <input
                className="adm-field is-wide"
                value={note}
                maxLength={300}
                placeholder="e.g. Added Robbin screenshots"
                onChange={(e) => setNote(e.target.value)}
                autoFocus
              />
            </label>
          </>
        )}
        {error && !shown.length ? <p className="adm-error">{error}</p> : null}
        <div className="adm-alert-buttons">
          <Button onClick={onClose}>{shown.length ? "Close" : "Cancel"}</Button>
          {shown.length ? null : (
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Publishing…" : "Publish"}
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

/* ---------- Sidebar ---------- */

function matches(node: TreeNode, q: string): boolean {
  return node.name.toLowerCase().includes(q) || node.children.some((c) => matches(c, q));
}

function Sidebar({
  content,
  selection,
  expanded,
  query,
  issueWhere,
  versionsCount,
  onQuery,
  onSelect,
  onToggle,
  onAdd,
}: {
  content: SiteContent;
  selection: Selection;
  expanded: Set<string>;
  query: string;
  issueWhere: Set<string>;
  versionsCount: number;
  onQuery: (q: string) => void;
  onSelect: (s: Selection) => void;
  onToggle: (id: string) => void;
  onAdd: (type: NodeType) => void;
}) {
  const q = query.trim().toLowerCase();
  const [menuOpen, setMenuOpen] = useState(false);

  const renderNodes = (nodes: TreeNode[], depth: number): React.ReactNode =>
    nodes
      .filter((n) => !q || matches(n, q))
      .map((n) => {
        const open = q ? true : expanded.has(n.id);
        const hasKids = n.children.length > 0;
        return (
          <li key={n.id}>
            <div className={`adm-side-row${selection === n.id ? " is-selected" : ""}`} style={{ paddingLeft: 8 + depth * 16 }}>
              {hasKids ? (
                <button
                  type="button"
                  className={`adm-side-disclosure${open ? " is-open" : ""}`}
                  aria-label={open ? `Collapse ${n.name}` : `Expand ${n.name}`}
                  aria-expanded={open}
                  onClick={() => onToggle(n.id)}
                >
                  <svg width="8" height="10" viewBox="0 0 8 10" aria-hidden="true">
                    <path d="M2 1.5 5.5 5 2 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              ) : (
                <span className="adm-side-disclosure" aria-hidden="true" />
              )}
              <button type="button" className="adm-side-select" onClick={() => onSelect(n.id)} aria-current={selection === n.id ? "page" : undefined}>
                {n.icon || n.type === "folder" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="adm-side-icon" src={n.icon?.src ?? "/macos-folder-256.png"} alt="" width={18} height={18} />
                ) : (
                  <span className={`adm-side-glyph is-${n.type}`} aria-hidden="true" />
                )}
                <span className="adm-side-name">{n.name || "Untitled"}</span>
                {issueWhere.has(n.id) ? <span className="adm-side-issue" title="Needs attention before publishing">!</span> : null}
              </button>
            </div>
            {hasKids && open ? <ul>{renderNodes(n.children, depth + 1)}</ul> : null}
          </li>
        );
      });

  return (
    <aside className="adm-sidebar">
      <div className="adm-search">
        <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
          <circle cx="5.5" cy="5.5" r="4" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8.6 8.6 12 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <input type="search" placeholder="Search" aria-label="Search items" value={query} onChange={(e) => onQuery(e.target.value)} />
      </div>

      <nav className="adm-side-nav" aria-label="Admin">
        <ul>
          <li>
            <div className={`adm-side-row is-top${selection === "profile" ? " is-selected" : ""}`}>
              <button type="button" className="adm-side-select" onClick={() => onSelect("profile")}>
                <span className="adm-side-avatar" aria-hidden="true">
                  {content.profile.name.trim().charAt(0) || "?"}
                </span>
                <span className="adm-side-name">
                  {content.profile.name || "Profile"}
                  <small>Profile, contact, root folder</small>
                </span>
                {issueWhere.has("profile") ? <span className="adm-side-issue">!</span> : null}
              </button>
            </div>
          </li>
        </ul>

        <p className="adm-side-heading">Folders &amp; Pages</p>
        <ul className="adm-side-tree">{renderNodes(content.tree, 0)}</ul>
        {q && !content.tree.some((n) => matches(n, q)) ? <p className="adm-side-none">No matches</p> : null}

        <p className="adm-side-heading">History</p>
        <ul>
          <li>
            <div className={`adm-side-row${selection === "versions" ? " is-selected" : ""}`}>
              <span className="adm-side-disclosure" aria-hidden="true" />
              <button type="button" className="adm-side-select" onClick={() => onSelect("versions")}>
                <span className="adm-side-glyph is-clock" aria-hidden="true" />
                <span className="adm-side-name">Version History</span>
                <span className="adm-side-count">{versionsCount}</span>
              </button>
            </div>
          </li>
        </ul>
      </nav>

      <div className="adm-side-footer">
        <button
          type="button"
          className="adm-iconbutton is-add"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Add item"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M6 2v8M2 6h8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        {menuOpen ? (
          <>
            <div className="adm-menu-scrim" onClick={() => setMenuOpen(false)} />
            <div className="adm-menu" role="menu" onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}>
              {(["folder", "page", "link"] as NodeType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="menuitem"
                  autoFocus={t === "folder"}
                  onClick={() => {
                    setMenuOpen(false);
                    onAdd(t);
                  }}
                >
                  New {t === "folder" ? "Folder" : t === "page" ? "Page" : "Link"}
                </button>
              ))}
            </div>
          </>
        ) : null}
        <span className="adm-side-footer-hint">Adds inside the selected folder</span>
      </div>
    </aside>
  );
}
