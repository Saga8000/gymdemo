"use client";

import { AlertTriangle, Check, Clock, Minus, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { STATUS_LABEL, initials } from "@/lib/format";
import type { PayStatus } from "@/lib/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* Button */

const VARIANT = {
  primary: "btn-primary bg-brand text-onbrand [--wipe:rgb(255_255_255/0.2)]",
  quiet: "bg-white/[0.08] text-ink [--wipe:#f4f2ee] hover:text-bg",
  outline: "border border-white/20 text-ink [--wipe:#f4f2ee] hover:text-bg",
  ghost: "text-muted [--wipe:rgb(255_255_255/0.1)] hover:text-ink",
  danger: "bg-bad/15 text-bad [--wipe:#ff6b66] hover:text-bg",
};
const SIZE = { sm: "btn-sm h-9 px-3.5 text-sm", md: "h-11 px-5 text-[15px]", lg: "h-14 px-7 text-base" };

export const btn = (variant: keyof typeof VARIANT = "primary", size: keyof typeof SIZE = "md", extra = "") =>
  cx(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold",
    "wipe transition-[transform,color,opacity] duration-200 active:scale-[0.96]",
    "disabled:pointer-events-none disabled:opacity-40",
    VARIANT[variant], SIZE[size], extra,
  );

export function Button({
  variant = "primary", size = "md", className, type = "button", ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANT; size?: keyof typeof SIZE }) {
  return <button type={type} className={btn(variant, size, className)} {...p} />;
}

export const IconButton = ({ label, icon: Icon, className, ...p }: { label: string; icon: LucideIcon } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" aria-label={label} title={label} className={cx("grid size-11 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,transform] hover:bg-ink hover:text-bg active:scale-90 disabled:opacity-40 md:size-10", className)} {...p}>
    <Icon size={18} aria-hidden />
  </button>
);

/* Surfaces */

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <section className={cx("rounded-2xl border border-white/10 bg-white/[0.035]", className)}>{children}</section>
);
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cx("skeleton rounded-lg", className)} />;

export const Avatar = ({ name, className }: { name: string; className?: string }) => (
  <span aria-hidden className={cx("grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-ink", className)}>{initials(name)}</span>
);

/* Status */

const STATUS: Record<PayStatus, { cls: string; icon: LucideIcon }> = {
  PAID: { cls: "bg-good/[0.14] text-good", icon: Check },
  PENDING: { cls: "bg-warn/[0.14] text-warn", icon: Clock },
  OVERDUE: { cls: "bg-bad/[0.14] text-bad", icon: AlertTriangle },
  FAILED: { cls: "bg-bad/[0.14] text-bad", icon: X },
  REFUNDED: { cls: "bg-white/10 text-muted", icon: Minus },
};
export function StatusBadge({ status, children }: { status: PayStatus; children?: ReactNode }) {
  const { cls, icon: Icon } = STATUS[status];
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-medium leading-none", cls)}>
      <Icon size={13} strokeWidth={2.5} aria-hidden />
      {children ?? STATUS_LABEL[status]}
    </span>
  );
}

/* Forms */

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: (p: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": note ? id + "n" : undefined })}
      {note && <p id={id + "n"} className={cx("mt-1.5 text-sm", error ? "text-bad" : "text-muted")}>{note}</p>}
    </div>
  );
}

export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; count?: number }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      {options.map((o) => (
        <button
          key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cx(
            "h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors md:h-9",
            value === o.value ? "border-ink bg-ink text-bg" : "border-white/15 text-muted hover:border-white/30 hover:text-ink",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={cx("ml-1.5 tabular-nums", value === o.value ? "text-bg/60" : "text-faint")}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* Dialogs: native <dialog> gives us focus trapping, Esc and an inert page */

function Dialog({ open, onClose, title, side, children, footer }: { open: boolean; onClose: () => void; title: string; side: "right" | "center"; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // start in the first box, except on phones, where that would throw up the keyboard
      if (matchMedia("(pointer: fine)").matches) d.querySelector<HTMLElement>("input.field")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className={cx(
        "fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0",
        side === "right" ? "open:flex open:justify-end" : "open:flex open:items-end open:justify-center sm:open:items-center sm:p-6",
      )}
    >
      <div
        className={cx(
          "flex flex-col border-white/10 bg-raised shadow-2xl",
          side === "right" ? "sheet-right h-full w-full max-w-[460px] border-l" : "sheet-center max-h-[92dvh] w-full max-w-[480px] rounded-t-2xl border sm:rounded-2xl",
        )}
      >
        <header className="flex items-center justify-between gap-4 border-b border-white/10 py-3 pl-6 pr-3">
          <h2 id={id} className="text-lg font-semibold">{title}</h2>
          <IconButton label="Close" icon={X} onClick={onClose} />
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-3 border-t border-white/10 px-6 py-4">{footer}</footer>}
      </div>
    </dialog>
  );
}
type DialogProps = Omit<Parameters<typeof Dialog>[0], "side">;
export const Drawer = (p: DialogProps) => <Dialog side="right" {...p} />;
export const Modal = (p: DialogProps) => <Dialog side="center" {...p} />;

export function Confirm({ open, title, body, action, onConfirm, onClose }: { open: boolean; title: string; body: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal
      open={open} onClose={onClose} title={title}
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>Keep</Button>
          <Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>{action}</Button>
        </>
      }
    >
      <p className="leading-relaxed text-muted">{body}</p>
    </Modal>
  );
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="px-6 py-14 text-center">
    <p className="font-semibold">{title}</p>
    {children && <div className="mx-auto mt-2 max-w-sm text-[15px] text-muted">{children}</div>}
  </div>
);
