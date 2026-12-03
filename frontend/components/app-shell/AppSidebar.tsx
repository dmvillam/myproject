"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { RefObject } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/Icon";
import { Brand } from "./Brand";

type AppSidebarProps = {
  sidebarRef: RefObject<HTMLElement | null>;
  onNavigate: () => void;
  onClose: () => void;
};

const SYSTEM_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/users", label: "Usuarios", icon: "users" },
  { href: "/roles", label: "Roles", icon: "lock" },
];

export function AppSidebar({
  sidebarRef,
  onNavigate,
  onClose,
}: AppSidebarProps) {
  const pathname = usePathname();
  const systemActive = pathname === "/users" || pathname === "/roles";
  const [toggleState, setToggleState] = useState<{
    path: string;
    open: boolean;
  } | null>(null);
  const systemOpen =
    toggleState?.path === pathname ? toggleState.open : systemActive;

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

          <li>
            <button
              className={`app-nav-link app-nav-toggle${
                systemActive ? " is-section-active" : ""
              }`}
              type="button"
              aria-expanded={systemOpen}
              aria-controls="system-nav"
              onClick={() =>
                setToggleState({ path: pathname, open: !systemOpen })
              }
            >
              <Icon name="settings" size={18} />
              <span>Sistema</span>
              <Icon name="chevronDown" size={15} className="app-nav-chevron" />
            </button>

            <ul
              className="app-nav-sub"
              id="system-nav"
              hidden={!systemOpen}
            >
              {SYSTEM_ITEMS.map((item) => {
                const active = pathname === item.href;

                return (
                  <li key={item.href}>
                    <Link
                      className={`app-nav-link app-nav-sublink${
                        active ? " is-active" : ""
                      }`}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={onNavigate}
                    >
                      <Icon name={item.icon} size={16} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
