"use client";

import { useEffect, useRef } from "react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  pending: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  pending,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const handleCancel = (event: Event) => {
      event.preventDefault();

      if (!pending) {
        onCancel();
      }
    };

    dialog.addEventListener("cancel", handleCancel);

    return () => dialog.removeEventListener("cancel", handleCancel);
  }, [onCancel, pending]);

  return (
    <dialog ref={dialogRef} className="user-dialog" aria-labelledby="confirm-title">
      {open ? (
        <div className="user-dialog-body">
          <header className="user-dialog-head">
            <h2 id="confirm-title">{title}</h2>
          </header>

          <p className="confirm-message">{message}</p>

          {error ? (
            <p className="form-error-banner" role="alert">
              {error}
            </p>
          ) : null}

          <div className="user-dialog-actions">
            <button
              className="button button-ghost"
              type="button"
              data-autofocus
              disabled={pending}
              onClick={onCancel}
            >
              Cancelar
            </button>

            <button
              className="button button-danger"
              type="button"
              disabled={pending}
              onClick={onConfirm}
            >
              {pending ? "Borrando…" : confirmLabel}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
