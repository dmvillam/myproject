"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { AuthUser } from "@/lib/auth";

type SessionValue = {
  user: AuthUser;
  setUser: (user: AuthUser) => void;
  can: (permission: string) => boolean;
};

const SessionContext = createContext<SessionValue | null>(null);

type SessionProviderProps = {
  user: AuthUser;
  children: ReactNode;
};

export function SessionProvider({ user, children }: SessionProviderProps) {
  const [current, setCurrent] = useState(user);
  const update = useCallback((next: AuthUser) => setCurrent(next), []);
  const can = useCallback(
    (permission: string) => current.permissions.includes(permission),
    [current],
  );
  const value = useMemo(
    () => ({ user: current, setUser: update, can }),
    [current, update, can],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

function useSessionValue(): SessionValue {
  const value = useContext(SessionContext);

  if (!value) {
    throw new Error("La sesión debe usarse dentro de <AuthGuard>.");
  }

  return value;
}

/**
 * Devuelve el usuario autenticado. Solo es válido dentro de `AuthGuard`.
 */
export function useSession(): AuthUser {
  return useSessionValue().user;
}

/**
 * Permite reflejar cambios del propio usuario sin recargar el panel.
 */
export function useSessionUpdater(): (user: AuthUser) => void {
  return useSessionValue().setUser;
}

/**
 * Comprueba si la sesión incluye una etiqueta de permiso.
 */
export function useCan(): (permission: string) => boolean {
  return useSessionValue().can;
}
