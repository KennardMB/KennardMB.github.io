"use client";

/**
 * macOS System Settings–style controls for the admin.
 * Grouped inset boxes, label-left/control-right rows, pop-up buttons, switches.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { upload, type UploadPurpose, type UploadResult } from "@/lib/admin/client";

export function Group({
  title,
  footer,
  children,
  id,
}: {
  title?: string;
  footer?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="adm-group" id={id}>
      {title ? <h2 className="adm-group-title">{title}</h2> : null}
      <div className="adm-box">{children}</div>
      {footer ? <div className="adm-group-footer">{footer}</div> : null}
    </section>
  );
}

/** One row in a group: label on the left, control on the right. `stacked` puts the control below. */
export function Row({
  label,
  hint,
  error,
  stacked,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  stacked?: boolean;
  children: ReactNode | ((id: string) => ReactNode);
}) {
  const id = useId();
  return (
    <div className={`adm-row${stacked ? " is-stacked" : ""}`}>
      <div className="adm-row-label">
        <label htmlFor={id}>{label}</label>
        {hint ? <p className="adm-hint">{hint}</p> : null}
        {error ? <p className="adm-error">{error}</p> : null}
      </div>
      <div className="adm-row-control">{typeof children === "function" ? children(id) : children}</div>
    </div>
  );
}

export function TextField({
  id,
  value,
  onChange,
  placeholder,
  type = "text",
  invalid,
  autoFocus,
  ariaLabel,
  wide,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: "text" | "email" | "url";
  invalid?: boolean;
  autoFocus?: boolean;
  ariaLabel?: string;
  wide?: boolean;
}) {
  return (
    <input
      id={id}
      className={`adm-field${wide ? " is-wide" : ""}`}
      type={type}
      value={value}
      placeholder={placeholder}
      aria-invalid={invalid || undefined}
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      spellCheck={type === "text"}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TextArea({
  id,
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      id={id}
      className="adm-field adm-textarea"
      value={value}
      rows={rows}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** Native <select> drawn as a macOS pop-up button. */
export function Select<T extends string>({
  id,
  value,
  onChange,
  options,
  ariaLabel,
}: {
  id?: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  ariaLabel?: string;
}) {
  return (
    <span className="adm-popup">
      <select
        id={id}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true">
        <path d="M1.5 4.5 4 2l2.5 2.5M1.5 7.5 4 10l2.5-2.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Toggle({
  id,
  checked,
  onChange,
  ariaLabel,
}: {
  id?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  ariaLabel?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      className="adm-switch"
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

export function ColorWell({
  id,
  value,
  onChange,
  ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  ariaLabel?: string;
}) {
  return (
    <span className="adm-colorwell">
      <input
        id={id}
        type="color"
        value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
      />
      <code>{value.toUpperCase()}</code>
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = "default",
  disabled,
  type = "button",
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "default" | "primary" | "destructive" | "plain" | "danger-plain";
  disabled?: boolean;
  type?: "button" | "submit";
  ariaLabel?: string;
}) {
  return (
    <button
      type={type}
      className={`adm-button is-${variant}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

/** Small square button for list editing: +, −, move up, move down. */
export function IconButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: "plus" | "minus" | "up" | "down";
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const paths = {
    plus: "M6 2v8M2 6h8",
    minus: "M2 6h8",
    up: "M2.5 7.5 6 4l3.5 3.5",
    down: "M2.5 4.5 6 8l3.5-3.5",
  };
  return (
    <button
      type="button"
      className="adm-iconbutton"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d={paths[icon]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/** "Choose…" button that uploads the picked file and reports the result. */
export function UploadButton({
  label,
  purpose,
  accept,
  project,
  onUploaded,
  onError,
  variant = "default",
}: {
  label: string;
  purpose: UploadPurpose;
  accept: string;
  /** Published media folder slug; omit for site-wide → `_shared`. */
  project?: string;
  onUploaded: (r: UploadResult, file: File) => void;
  onError: (message: string) => void;
  variant?: "default" | "primary";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            onUploaded(await upload(file, purpose, project), file);
          } catch (err) {
            onError(err instanceof Error ? err.message : "Upload failed.");
          } finally {
            setBusy(false);
          }
        }}
      />
      <Button variant={variant} disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? "Uploading…" : label}
      </Button>
    </>
  );
}

export function Thumb({ src, kind }: { src?: string; kind: "image" | "video" | "embed" }) {
  if (kind === "image" && src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="adm-thumb" src={src} alt="" />;
  }
  if (kind === "video" && src) {
    return <video className="adm-thumb" src={src} muted preload="metadata" aria-hidden="true" />;
  }
  return (
    <span className="adm-thumb is-placeholder" aria-hidden="true">
      {kind === "embed" ? "▶︎" : ""}
    </span>
  );
}

/* ---------- Dialogs ---------- */

export type ConfirmRequest = {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
};

/** macOS-style alert: app icon, bold title, message, Cancel + action. */
export function Dialog({
  open,
  onClose,
  children,
  labelledBy,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy: string;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`adm-dialog${wide ? " is-wide" : ""}`}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onCancel={onClose}
    >
      {open ? children : null}
    </dialog>
  );
}

export function ConfirmDialog({
  request,
  onClose,
}: {
  request: ConfirmRequest | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={Boolean(request)} onClose={onClose} labelledBy="adm-confirm-title">
      {request ? (
        <div className="adm-alert">
          <AppIcon />
          <h2 id="adm-confirm-title">{request.title}</h2>
          <div className="adm-alert-message">{request.message}</div>
          <div className="adm-alert-buttons">
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant={request.destructive ? "destructive" : "primary"}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await request.onConfirm();
                } finally {
                  setBusy(false);
                  onClose();
                }
              }}
            >
              {request.confirmLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}

export function AppIcon() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="adm-alert-icon" src="/macos-folder-256.png" alt="" width={56} height={56} />;
}
