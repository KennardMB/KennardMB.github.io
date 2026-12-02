/** Browser-side calls to /api/admin/*. */
import type { SiteContent, VersionMeta } from "@/lib/content/types";
import type { Issue } from "@/lib/content/validate";
import { MAX_UPLOAD_BYTES } from "./limits";

export class ApiError extends Error {
  constructor(
    message: string,
    public issues: Issue[] = [],
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status}).`, body.issues);
  return body as T;
}

const json = (method: string, data: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

export const api = {
  saveDraft: (content: SiteContent) => call<{ ok: true }>("/api/admin/content", json("PUT", content)),
  discardDraft: () =>
    call<{ content: SiteContent; hasDraft: false }>("/api/admin/content", { method: "DELETE" }),
  publish: (note: string) =>
    call<{ version: VersionMeta; versions: VersionMeta[] }>("/api/admin/publish", json("POST", { note })),
  versions: () => call<{ versions: VersionMeta[] }>("/api/admin/versions"),
  restore: (id: string) =>
    call<{ content: SiteContent; hasDraft: true }>(
      `/api/admin/versions/${encodeURIComponent(id)}/restore`,
      { method: "POST" },
    ),
};

export type UploadResult = {
  type: "image" | "video" | "pdf";
  src: string;
  width?: number;
  height?: number;
  bytes: number;
  originalBytes?: number;
};

export type UploadPurpose = "image" | "media" | "icon" | "pdf";

/** image = images only, media = images or videos, icon = small square image (SVG allowed), pdf = CV. */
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

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}
