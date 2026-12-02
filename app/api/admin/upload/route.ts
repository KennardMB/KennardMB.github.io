import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { errorResponse, guard } from "@/lib/admin/guard";
import { MAX_UPLOAD_BYTES } from "@/lib/admin/limits";
import { isMediaSlug } from "@/lib/admin/media-slug";

/** Longest edge after resizing. Big enough for a 2x retina pane, small enough to load fast. */
const MAX_IMAGE_EDGE = 2000;
/** Icons show at most 128 px; 512 covers 3x screens with room to spare. */
const MAX_ICON_EDGE = 512;

const MEDIA_ROOT = path.join(process.cwd(), "public", "media");

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };

function safeBase(name: string): string {
  return (
    path
      .parse(name)
      .name.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "file"
  );
}

function projectDir(raw: FormDataEntryValue | null): { dir: string; urlPrefix: string } {
  const project = typeof raw === "string" && isMediaSlug(raw) ? raw : "_shared";
  return {
    dir: path.join(MEDIA_ROOT, project),
    urlPrefix: `/media/${project}`,
  };
}

/** Checks the file's first bytes so a renamed file can't slip through. */
function looksLike(buf: Buffer, kind: "mp4" | "webm" | "pdf"): boolean {
  if (kind === "mp4") return buf.subarray(4, 8).toString("latin1") === "ftyp";
  if (kind === "webm") return buf.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return buf.subarray(0, 5).toString("latin1") === "%PDF-";
}

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

export async function POST(request: NextRequest) {
  const blocked = guard(request);
  if (blocked) return blocked;

  try {
    const form = await request.formData();
    const file = form.get("file");
    const purpose = form.get("purpose"); // "image" | "media" | "icon" | "pdf"
    if (!(file instanceof File)) throw new Error("No file received.");
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(
        `“${file.name}” is ${mb(file.size)}. Files must be 25 MB or smaller — compress it, or add a video as a YouTube/Vimeo link instead.`,
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const { dir, urlPrefix } = projectDir(form.get("project"));
    const id = `${safeBase(file.name)}-${randomBytes(3).toString("hex")}`;
    await mkdir(dir, { recursive: true });

    if (purpose === "pdf") {
      if (!looksLike(buf, "pdf")) throw new Error("That file isn’t a PDF.");
      await writeFile(path.join(dir, `${id}.pdf`), buf);
      return Response.json({ type: "pdf", src: `${urlPrefix}/${id}.pdf`, bytes: buf.length });
    }

    // Icons: SVGs are rasterised here, so no SVG (and no script inside one) is ever served.
    if (purpose === "icon" && (IMAGE_TYPES.has(file.type) || file.type === "image/svg+xml")) {
      const { data, info } = await sharp(buf, { density: 300 })
        .rotate()
        .resize({ width: MAX_ICON_EDGE, height: MAX_ICON_EDGE, fit: "inside", withoutEnlargement: file.type !== "image/svg+xml" })
        .webp({ quality: 90, alphaQuality: 100 })
        .toBuffer({ resolveWithObject: true });
      await writeFile(path.join(dir, `${id}.webp`), data);
      return Response.json({
        type: "image",
        src: `${urlPrefix}/${id}.webp`,
        width: info.width,
        height: info.height,
        bytes: data.length,
        originalBytes: buf.length,
      });
    }

    if (IMAGE_TYPES.has(file.type)) {
      const animated = file.type === "image/gif" || file.type === "image/webp";
      const { data, info } = await sharp(buf, { animated })
        .rotate()
        .resize({
          width: MAX_IMAGE_EDGE,
          height: MAX_IMAGE_EDGE,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true });
      await writeFile(path.join(dir, `${id}.webp`), data);
      return Response.json({
        type: "image",
        src: `${urlPrefix}/${id}.webp`,
        width: info.width,
        height: info.pageHeight ?? info.height,
        bytes: data.length,
        originalBytes: buf.length,
      });
    }

    const ext = VIDEO_TYPES[file.type];
    if (purpose === "media" && ext) {
      if (!looksLike(buf, ext as "mp4" | "webm")) throw new Error(`That file isn’t a valid ${ext.toUpperCase()} video.`);
      await writeFile(path.join(dir, `${id}.${ext}`), buf);
      return Response.json({ type: "video", src: `${urlPrefix}/${id}.${ext}`, bytes: buf.length });
    }

    throw new Error(
      purpose === "media"
        ? "Use a JPEG, PNG, WebP, AVIF or GIF image, or an MP4 or WebM video."
        : purpose === "icon"
          ? "Use a PNG, WebP, SVG, JPEG, AVIF or GIF image."
          : "Use a JPEG, PNG, WebP, AVIF or GIF image.",
    );
  } catch (e) {
    return errorResponse(e);
  }
}
