"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

type ToastProps = {
  message: string;
  onDismiss: () => void;
};

const VISIBLE_DURATION_MS = 5000;
const EXIT_DURATION_MS = 220;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Toast({ message, onDismiss }: ToastProps) {
  const [leaving, setLeaving] = useState(false);
  const toastRef = useRef<HTMLDivElement>(null);
  const dismissingRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (dismissingRef.current) {
      return;
    }

    dismissingRef.current = true;

    if (prefersReducedMotion()) {
      onDismiss();
      return;
    }

    setLeaving(true);
    exitTimerRef.current = window.setTimeout(onDismiss, EXIT_DURATION_MS);
  }, [onDismiss]);

  useEffect(() => {
    const toast = toastRef.current;

    if (toast && typeof toast.showPopover === "function") {
      try {
        toast.showPopover();
      } catch {
        // El toast sigue visible con position: fixed si el navegador no lo permite.
      }
    }

    return () => {
      if (toast?.matches(":popover-open")) {
        toast.hidePopover();
      }
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(dismiss, VISIBLE_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [dismiss]);

  useEffect(
    () => () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    },
    [],
  );

  return (
    <div
      ref={toastRef}
      className={`user-toast${leaving ? " is-leaving" : ""}`}
      popover="manual"
    >
      <span className="user-toast-icon" aria-hidden="true">
        <Icon name="check" size={16} />
      </span>

      <p className="user-toast-message">{message}</p>

      <button
        className="icon-button icon-button-quiet user-toast-close"
        type="button"
        onClick={dismiss}
        aria-label="Cerrar aviso"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}
