/** Folder segment under public/media/. */
export const MEDIA_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Content id → published media folder. Only special-case woohoo-land. */
const OVERRIDES: Record<string, string> = {
  "woohoo-land": "woohoo",
};

export function isMediaSlug(value: string): boolean {
  return MEDIA_SLUG_RE.test(value);
}

/** Returns a media folder slug for a tree node id, or undefined if none. */
export function mediaSlug(contentId: string): string | undefined {
  const mapped = OVERRIDES[contentId] ?? contentId;
  return isMediaSlug(mapped) ? mapped : undefined;
}
