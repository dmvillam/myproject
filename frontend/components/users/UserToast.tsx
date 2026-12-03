"use client";

import { useEffect } from "react";
import { Icon } from "@/components/Icon";

type UserToastProps = {
  message: string;
  onDismiss: () => void;
};

export function UserToast({ message, onDismiss }: UserToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 6000);

    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div className="user-toast">
      <span className="user-toast-icon" aria-hidden="true">
        <Icon name="check" size={16} />
      </span>

      <p className="user-toast-message">
        {message}
      </p>

      <button
        className="icon-button icon-button-quiet user-toast-close"
        type="button"
        onClick={onDismiss}
        aria-label="Cerrar aviso"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}
