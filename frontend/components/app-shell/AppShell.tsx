"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { AppTopbar } from "./AppTopbar";

const MOBILE_QUERY = "(max-width: 1024px)";

type AppShellProps = {
  children: ReactNode;
};

function subscribeMobile(callback: () => void): () => void {
  const query = window.matchMedia(MOBILE_QUERY);

  query.addEventListener("change", callback);

  return () => query.removeEventListener("change", callback);
}

function getMobileSnapshot(): boolean {
  return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerMobileSnapshot(): boolean {
  return false;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerMobileSnapshot,
  );
  const [collapsed, setCollapsed] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const mobileOpen = openPath === pathname;

  const closeMobile = useCallback(() => {
    setOpenPath(null);
    toggleRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      closeMobile();
    }

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, closeMobile]);

  useEffect(() => {
    if (!mobileOpen || !isMobile) {
      return;
    }

    const firstLink =
      sidebarRef.current?.querySelector<HTMLElement>(".app-nav-link");

    firstLink?.focus();
  }, [mobileOpen, isMobile]);

  function toggleSidebar(): void {
    if (isMobile) {
      setOpenPath((current) => (current === pathname ? null : pathname));
      return;
    }

    setCollapsed((value) => !value);
  }

  const sidebarVisible = isMobile ? mobileOpen : !collapsed;

  return (
    <div
      className={`app-shell${collapsed ? " is-collapsed" : ""}${
        mobileOpen ? " nav-open" : ""
      }`}
    >
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <AppSidebar
        sidebarRef={sidebarRef}
        onNavigate={() => setOpenPath(null)}
        onClose={closeMobile}
      />

      <button
        className="app-sidebar-backdrop"
        type="button"
        onClick={closeMobile}
        aria-label="Cerrar navegación"
        tabIndex={-1}
      />

      <div className="app-main">
        <AppTopbar
          sidebarVisible={sidebarVisible}
          onToggleSidebar={toggleSidebar}
          toggleRef={toggleRef}
        />

        <main className="app-content" id="contenido">
          {children}
        </main>
      </div>
    </div>
  );
}
