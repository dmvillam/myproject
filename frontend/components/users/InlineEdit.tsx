"use client";

import { useRef, useState } from "react";

type InlineEditProps = {
  value: string;
  label: string;
  onCommit: (value: string) => void;
  onCancel: () => void;
};

export function InlineEdit({
  value,
  label,
  onCommit,
  onCancel,
}: InlineEditProps) {
  const [draft, setDraft] = useState(value);
  const cancelled = useRef(false);

  return (
    <input
      className="user-inline-input"
      value={draft}
      aria-label={label}
      autoFocus
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
          return;
        }

        if (event.key === "Escape") {
          event.preventDefault();
          cancelled.current = true;
          event.currentTarget.blur();
        }
      }}
      onBlur={() => {
        if (cancelled.current) {
          onCancel();
          return;
        }

        onCommit(draft);
      }}
    />
  );
}
