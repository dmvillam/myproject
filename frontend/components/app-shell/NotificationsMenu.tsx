"use client";

import { Icon } from "@/components/Icon";
import { useDismissable } from "./useDismissable";

export function NotificationsMenu() {
  const { open, setOpen, containerRef, triggerRef } =
    useDismissable<HTMLDivElement>();

  return (
    <div className="app-menu" ref={containerRef}>
      <button
        ref={triggerRef}
        className="icon-button app-bell"
        type="button"
        aria-expanded={open}
        aria-controls="app-notifications"
        aria-label="Notificaciones"
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="bell" />
      </button>

      {open ? (
        <div className="app-dropdown app-notifications" id="app-notifications">
          <p className="app-dropdown-title">Notificaciones</p>
          <p className="app-dropdown-empty">No tienes notificaciones.</p>
        </div>
      ) : null}
    </div>
  );
}
