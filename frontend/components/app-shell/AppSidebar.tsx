"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { RefObject } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/Icon";
import { Brand } from "./Brand";

type AppSidebarProps = {
  sidebarRef: RefObject<HTMLElement | null>;
  onNavigate: () => void;
  onClose: () => void;
};

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Dashboard", icon: "grid" },
  { href: "/users", label: "Usuarios", icon: "users" },
];

export function AppSidebar({
  sidebarRef,
  onNavigate,
  onClose,
}: AppSidebarProps) {
  const pathname = usePathname();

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
          {items.map((item) => {
            const active = pathname === item.href;

            return (
              <li key={item.href}>
                <Link
                  className={`app-nav-link${active ? " is-active" : ""}`}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={onNavigate}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
