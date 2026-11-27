"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { AuthUser } from "@/lib/auth";

const SessionContext = createContext<AuthUser | null>(null);

type SessionProviderProps = {
  user: AuthUser;
  children: ReactNode;
};

export function SessionProvider({ user, children }: SessionProviderProps) {
  return (
    <SessionContext.Provider value={user}>{children}</SessionContext.Provider>
  );
}

/**
 * Devuelve el usuario autenticado. Solo es válido dentro de `AuthGuard`.
 */
export function useSession(): AuthUser {
  const user = useContext(SessionContext);

  if (!user) {
    throw new Error("useSession debe usarse dentro de <AuthGuard>.");
  }

  return user;
}
