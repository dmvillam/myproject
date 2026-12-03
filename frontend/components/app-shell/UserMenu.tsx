"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { ApiError } from "@/lib/api";
import { logout } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { useDismissable } from "./useDismissable";

const LOGOUT_ERROR = "No se pudo cerrar la sesión. Inténtalo de nuevo.";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? "";

  return `${first}${second}`.toUpperCase();
}

export function UserMenu() {
  const router = useRouter();
  const { name, email, role } = useSession();
  const { open, setOpen, containerRef, triggerRef } =
    useDismissable<HTMLDivElement>();
  const logoutRef = useRef<HTMLButtonElement>(null);
  const inFlight = useRef(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const initials = getInitials(name);

  useEffect(() => {
    if (open && logoutError) {
      logoutRef.current?.focus();
    }
  }, [open, logoutError]);

  function close(): void {
    setLogoutError(null);
    setOpen(false);
  }

  function toggleMenu(): void {
    if (open) {
      close();

      return;
    }

    setLogoutError(null);
    setOpen(true);
  }

  async function handleLogout(): Promise<void> {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    setLoggingOut(true);
    setLogoutError(null);

    try {
      await logout();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/login");
        return;
      }

      setLogoutError(LOGOUT_ERROR);
      setOpen(true);
      return;
    } finally {
      inFlight.current = false;
      setLoggingOut(false);
    }

    router.replace("/login");
  }

  return (
    <div className="app-user" ref={containerRef}>
      <button
        ref={triggerRef}
        className="app-user-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="app-user-menu"
        onClick={toggleMenu}
      >
        <span className="app-avatar" aria-hidden="true">
          {initials || <Icon name="user" size={18} />}
        </span>
        <span className="app-user-copy">
          <strong>{name}</strong>
          <small>{role?.name ?? "Sin rol"}</small>
        </span>
        <Icon name="chevronDown" size={14} className="app-user-chevron" />
      </button>

      {open ? (
        <div className="app-dropdown app-user-menu" id="app-user-menu">
          <div className="app-user-head">
            <strong>{name}</strong>
            <small>{email}</small>
            <small>{role?.name ?? "Sin rol"}</small>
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

          <button
            ref={logoutRef}
            className="app-dropdown-item"
            type="button"
            disabled={loggingOut}
            aria-busy={loggingOut}
            onClick={() => {
              void handleLogout();
            }}
          >
            <Icon name="logout" size={16} />
            <span>{loggingOut ? "Cerrando sesión…" : "Cerrar sesión"}</span>
          </button>

          {logoutError ? (
            <p className="app-dropdown-error" role="alert">
              {logoutError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
