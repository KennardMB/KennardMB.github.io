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
      srcSet="/macos-folder-256.png 256w, /macos-folder.png 1024w"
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
