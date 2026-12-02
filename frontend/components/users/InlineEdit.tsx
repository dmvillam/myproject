"use client";

import { useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api";

type InlineEditProps = {
  value: string;
  label: string;
  emptyMessage: string;
  onSubmit: (value: string) => Promise<void>;
  onCancel: () => void;
};

export function InlineEdit({
  value,
  label,
  emptyMessage,
  onSubmit,
  onCancel,
}: InlineEditProps) {
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const cancelled = useRef(false);

  async function commit(): Promise<void> {
    if (inFlight.current || cancelled.current) {
      return;
    }

    const next = draft.trim();

    if (next === value) {
      onCancel();
      return;
    }

    if (!next) {
      setError(emptyMessage);
      inputRef.current?.focus();
      return;
    }

    inFlight.current = true;
    setSaving(true);
    setError(null);

    try {
      await onSubmit(next);
    } catch (cause) {
      setError(getErrorMessage(cause, "No se pudo guardar el cambio."));
      inputRef.current?.focus();
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="inline-edit">
      <input
        ref={inputRef}
        className={`user-inline-input${error ? " is-invalid" : ""}`}
        value={draft}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "inline-edit-error" : undefined}
        autoFocus
        disabled={saving}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void commit();
            return;
          }

          if (event.key === "Escape") {
            event.preventDefault();
            cancelled.current = true;
            onCancel();
          }
        }}
        onBlur={() => {
          if (!cancelled.current) {
            void commit();
          }
        }}
      />

      {saving ? (
        <p className="inline-edit-hint" role="status">
          Guardando…
        </p>
      ) : null}

      {error ? (
        <p className="inline-edit-error" id="inline-edit-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
