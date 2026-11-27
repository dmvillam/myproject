"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { me } from "@/lib/auth";
import type { AuthUser } from "@/lib/auth";
import { SessionProvider } from "@/lib/session";
import styles from "./AuthGuard.module.css";

type SessionStatus = "checking" | "authorized" | "error";

type AuthGuardProps = {
  children: ReactNode;
};

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const [status, setStatus] = useState<SessionStatus>("checking");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function checkSession(): Promise<void> {
      setStatus("checking");

      try {
        const sessionUser = await me();

        if (active) {
          setUser(sessionUser);
          setStatus("authorized");
        }
      } catch (error) {
        if (!active) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          const current = `${window.location.pathname}${window.location.search}`;
          router.replace(`/login?next=${encodeURIComponent(current)}`);

          return;
        }

        setStatus("error");
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, [attempt, router]);

  if (status === "authorized" && user) {
    return <SessionProvider user={user}>{children}</SessionProvider>;
  }

  return (
    <div className={styles.guard}>
      {status === "checking" ? (
        <p className={styles.message} role="status" aria-live="polite">
          Comprobando la sesión…
        </p>
      ) : (
        <div className={styles.panel} role="alert">
          <h1 className={styles.title}>No se pudo comprobar la sesión</h1>
          <p className={styles.text}>
            Revisa tu conexión con el servidor e inténtalo de nuevo.
          </p>
          <button
            className={styles.retry}
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Reintentar
          </button>
        </div>
      )}
    </div>
  );
}
