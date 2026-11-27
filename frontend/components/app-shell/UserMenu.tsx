"use client";

import { Icon } from "@/components/Icon";
import { useSession } from "@/lib/session";
import { useDismissable } from "./useDismissable";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? "";

  return `${first}${second}`.toUpperCase();
}

export function UserMenu() {
  const { name, email } = useSession();
  const { open, setOpen, containerRef, triggerRef } =
    useDismissable<HTMLDivElement>();
  const initials = getInitials(name);

  function close(): void {
    setOpen(false);
  }

  return (
    <div className="app-user" ref={containerRef}>
      <button
        ref={triggerRef}
        className="app-user-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="app-user-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="app-avatar" aria-hidden="true">
          {initials || <Icon name="user" size={18} />}
        </span>
        <span className="app-user-copy">
          <strong>{name}</strong>
          <small>Administrador</small>
        </span>
        <Icon name="chevronDown" size={14} className="app-user-chevron" />
      </button>

      {open ? (
        <div className="app-dropdown app-user-menu" id="app-user-menu">
          <div className="app-user-head">
            <strong>{name}</strong>
            <small>{email}</small>
          </div>

          <button className="app-dropdown-item" type="button" onClick={close}>
            <Icon name="user" size={16} />
            <span>Perfil</span>
          </button>

          <button className="app-dropdown-item" type="button" onClick={close}>
            <Icon name="settings" size={16} />
            <span>Configuración</span>
          </button>

          <hr className="app-dropdown-sep" />

          <button className="app-dropdown-item" type="button" onClick={close}>
            <Icon name="logout" size={16} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
