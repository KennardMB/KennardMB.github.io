import type { NodeIcon } from "@/lib/content/types";

type FolderIconProps = {
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function FolderIcon({ className, sizes = "36px", priority = false }: FolderIconProps) {
  return (
    <img
      className={className}
      src="/macos-folder-256.png"
      srcSet="/macos-folder-256.png 256w, /macos-folder-512.png 512w"
      sizes={sizes}
      alt=""
      draggable={false}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}

export function FileDot() {
  return <span className="file-dot" aria-hidden="true" />;
}

/** An item's custom icon (uploaded in the admin), drawn where the folder icon would be. */
export function CustomIcon({ src, className }: { src: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={`custom-icon ${className ?? ""}`} src={src} alt="" draggable={false} decoding="async" />
  );
}

/** Uploaded image, pasted emoji / SF Symbol, or the default folder / dot. */
export function ItemIcon({
  icon,
  className,
  fallback = "folder",
  sizes,
  priority,
}: {
  icon?: NodeIcon;
  className?: string;
  fallback?: "folder" | "dot";
  sizes?: string;
  priority?: boolean;
}) {
  if (icon && "src" in icon && icon.src) return <CustomIcon src={icon.src} className={className} />;
  if (icon && "glyph" in icon && icon.glyph) {
    return (
      <span className={`icon-glyph${className ? ` ${className}` : ""}`} aria-hidden="true">
        {icon.glyph}
      </span>
    );
  }
  if (fallback === "dot") return <FileDot />;
  return <FolderIcon className={className} sizes={sizes} priority={priority} />;
}
