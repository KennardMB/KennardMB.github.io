/**
 * Shape of content/site.json (published), content/draft.json and every
 * content/versions/*.json snapshot. Bump `schema` if this changes incompatibly.
 */

export type Profile = {
  name: string;
  /** Shown after the name: "Kennard Mahib — Product, Games, Operations". */
  tagline: string;
  email: string;
  linkedin: string;
  /** CV link. A full https URL, such as a Google Drive share link. */
  cv: string;
};

export type InfoRow = { label: string; value: string };

/** Where a preview-pane button goes. email / linkedin / cv follow the Profile. */
export type LinkTarget = "email" | "linkedin" | "cv" | "url";

export type PanelAction = {
  label: string;
  target: LinkTarget;
  /** Only for target "url". */
  url?: string;
  primary: boolean;
};

/**
 * `focus` is the vertical crop inside a fixed frame (the content header).
 * 0 shows the top of the image, 100 shows the bottom. Omitted means centered.
 */
export type MediaItem =
  | { type: "image"; src: string; alt: string; caption?: string; focus?: number }
  | { type: "video"; src: string; alt: string; poster?: string; caption?: string; focus?: number }
  /** YouTube, Vimeo or Cloudflare Stream link. */
  | { type: "embed"; url: string; alt: string; caption?: string };

export type Background =
  | { mode: "default" }
  | { mode: "color"; color: string }
  | { mode: "gradient"; from: string; to: string; angle: number }
  | { mode: "image"; src: string };

export type Artwork = { src: string; alt: string };

/** One text-and-image row inside a content panel. */
export type StoryBlock = {
  title: string;
  body: string;
  image?: Artwork;
  /** Which side the image sits on. Ignored when the block has no image. */
  imageSide: "left" | "right";
};

/**
 * Wide story shown instead of the detail column.
 * Hero, then headline with call-to-action buttons, then text/image rows.
 */
export type Story = {
  hero?: MediaItem;
  headline: string;
  subheadline: string;
  blocks: StoryBlock[];
};

export type PanelLayout = "detail" | "content";

export type Panel = {
  /**
   * "detail" is the Finder column on the right.
   * "content" is the wide story. Omitted means detail, so older files still load.
   */
  layout?: PanelLayout;
  /** Only read when layout is "content". */
  story?: Story;
  /** Second line under the name, Finder's "Kind – size" slot. */
  kind: string;
  /** Artwork for the preview stage. Without it the stage shows the folder icon. */
  artwork?: Artwork;
  summary: string;
  info: InfoRow[];
  /** Detail pane buttons, or the content panel's top-right calls to action. */
  actions: PanelAction[];
  media: MediaItem[];
  /** Background of the media column. */
  background: Background;
};

/** folder: can hold children. page: a document row. link: opens `url` in a new tab. */
export type NodeType = "folder" | "page" | "link";

/** Image upload, or one pasted emoji / SF Symbol character. */
export type NodeIcon = { src: string } | { glyph: string };

export type TreeNode = {
  /** Stable id. Generated once; renaming an item doesn't change it. */
  id: string;
  name: string;
  type: NodeType;
  url?: string;
  /** Custom icon replacing the folder (or page dot) in the tree and preview pane. */
  icon?: NodeIcon;
  panel: Panel;
  children: TreeNode[];
};

export type SiteContent = {
  schema: 1;
  profile: Profile;
  /** Preview for the root folder (the big folder with your name). */
  root: Panel;
  tree: TreeNode[];
};

export type VersionMeta = {
  id: string;
  publishedAt: string;
  note: string;
};

export type VersionFile = VersionMeta & { content: SiteContent };
