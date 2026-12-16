import type { ReactNode } from "react";
import { X } from "lucide-react";

import { useTelegramBack } from "@/hooks/useTelegramBack";
import { cn } from "@/lib/classNames";

type GazetteDialogProps = {
  label: string;
  className?: string;
  onBack: () => void;
  onBackdropClick?: () => void;
  children: ReactNode;
};

// A paper panel over a dimmed screen. It holds the back arrow for as long as it is mounted.
export function GazetteDialog({
  label,
  className,
  onBack,
  onBackdropClick,
  children,
}: GazetteDialogProps) {
  useTelegramBack(onBack);
  return (
    <div className="gazette-dialog-backdrop" role="presentation" onClick={onBackdropClick}>
      <div
        className={cn("gazette-dialog-panel", className)}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

type GazetteDialogTitleProps = {
  title: string;
  close?: { label: string; disabled: boolean; onClose: () => void };
};

export function GazetteDialogTitle({ title, close }: GazetteDialogTitleProps) {
  return (
    <>
      {close && (
        <button
          type="button"
          className="gazette-dialog-close"
          aria-label={close.label}
          disabled={close.disabled}
          onClick={() => close.onClose()}
        >
          <X className="size-4" strokeWidth={1.75} />
        </button>
      )}
      <h2 className="gazette-dialog-title">{title}</h2>
    </>
  );
}
