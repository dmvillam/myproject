"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/Icon";
import { listModules, buildNavigation } from "@/lib/modules";
import type { Module } from "@/lib/modules";
import { useCan } from "@/lib/session";
import { Brand } from "./Brand";

type AppSidebarProps = {
  sidebarRef: RefObject<HTMLElement | null>;
  onNavigate: () => void;
  onClose: () => void;
};

type LoadState = "loading" | "ready" | "error";

const ICONS: Record<string, IconName> = {
  settings: "settings",
  users: "users",
  lock: "lock",
  layers: "layers",
};

function resolveIcon(icon: string | null): IconName {
  return (icon && ICONS[icon]) || "layers";
}

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar({
  sidebarRef,
  onNavigate,
  onClose,
}: AppSidebarProps) {
  const pathname = usePathname();
  const can = useCan();
  const [modules, setModules] = useState<Module[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>({});
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async (): Promise<void> => {
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    setState("loading");
    setLoadError(null);

    try {
      const data = await listModules(controller.signal);

      if (controller.signal.aborted) {
        return;
      }

      setModules(data);
      setState("ready");
    } catch (cause) {
      if (controller.signal.aborted) {
        return;
      }

      setLoadError(
        cause instanceof Error
          ? cause.message
          : "No se pudo cargar la navegación.",
      );
      setState("error");
    }
  }, []);

  useEffect(() => {
    let active = true;

    queueMicrotask(() => {
      if (active) {
        void load();
      }
    });

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [load]);

  const groups = buildNavigation(modules)
    .map((group) => {
      const visibleChildren = group.children.filter((child) =>
        can(`${child.path}.visible`),
      );

      return {
        ...group,
        children: visibleChildren,
        rootVisible: group.module.relativeHref
          ? can(`${group.module.path}.visible`)
          : false,
      };
    })
    .filter(
      (group) =>
        group.children.length > 0 ||
        (group.rootVisible && group.module.relativeHref !== null),
    );

  function toggleGroup(module: Module, active: boolean): void {
    setOpenGroups((current) => ({
      ...current,
      [module.id]: !(current[module.id] ?? active),
    }));
  }

  return (
    <aside
      className="app-sidebar"
      id="app-sidebar"
      aria-label="Navegación principal"
      ref={sidebarRef}
    >
      <div className="app-sidebar-head">
        <Brand />

        <button
          className="icon-button app-sidebar-close"
          type="button"
          onClick={onClose}
          aria-label="Cerrar navegación"
        >
          <Icon name="close" size={18} />
        </button>
      </div>

      <nav className="app-nav" aria-label="Navegación del panel">
        <ul>
          <li>
            <Link
              className={`app-nav-link${pathname === "/" ? " is-active" : ""}`}
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              onClick={onNavigate}
            >
              <Icon name="grid" size={18} />
              <span>Dashboard</span>
            </Link>
          </li>

          {state === "loading" ? (
            <li>
              <div className="app-nav-skeleton" role="status" aria-live="polite">
                <span className="skeleton-row" />
                <span className="skeleton-row" />
                <span className="sr-only">Cargando navegación…</span>
              </div>
            </li>
          ) : null}

          {state === "error" ? (
            <li>
              <div className="app-nav-error" role="alert">
                <p>{loadError ?? "No se pudo cargar la navegación."}</p>
                <button
                  className="button button-ghost"
                  type="button"
                  onClick={() => {
                    void load();
                  }}
                >
                  Reintentar
                </button>
              </div>
            </li>
          ) : null}

          {state === "ready"
            ? groups.map((group) => {
                const active = group.children.some((child) =>
                  child.relativeHref
                    ? isActivePath(pathname, child.relativeHref)
                    : false,
                );
                const open = openGroups[group.module.id] ?? active;

                if (group.children.length === 0 && group.module.relativeHref) {
                  const linkActive = isActivePath(
                    pathname,
                    group.module.relativeHref,
                  );

                  return (
                    <li key={group.module.id}>
                      <Link
                        className={`app-nav-link${
                          linkActive ? " is-active" : ""
                        }`}
                        href={group.module.relativeHref}
                        aria-current={linkActive ? "page" : undefined}
                        onClick={onNavigate}
                      >
                        <Icon name={resolveIcon(group.module.icon)} size={18} />
                        <span>{group.module.name}</span>
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={group.module.id}>
                    <button
                      className={`app-nav-link app-nav-toggle${
                        active ? " is-section-active" : ""
                      }`}
                      type="button"
                      aria-expanded={open}
                      aria-controls={`module-nav-${group.module.id}`}
                      onClick={() => toggleGroup(group.module, active)}
                    >
                      <Icon name={resolveIcon(group.module.icon)} size={18} />
                      <span>{group.module.name}</span>
                      <Icon
                        name="chevronDown"
                        size={15}
                        className="app-nav-chevron"
                      />
                    </button>

                    <ul
                      className="app-nav-sub"
                      id={`module-nav-${group.module.id}`}
                      hidden={!open}
                    >
                      {group.children.map((child) => {
                        const childActive = child.relativeHref
                          ? isActivePath(pathname, child.relativeHref)
                          : false;

                        if (!child.relativeHref) {
                          return null;
                        }

                        return (
                          <li key={child.id}>
                            <Link
                              className={`app-nav-link app-nav-sublink${
                                childActive ? " is-active" : ""
                              }`}
                              href={child.relativeHref}
                              aria-current={childActive ? "page" : undefined}
                              onClick={onNavigate}
                            >
                              <Icon name={resolveIcon(child.icon)} size={16} />
                              <span>{child.name}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })
            : null}
        </ul>
      </nav>
    </aside>
  );
}
