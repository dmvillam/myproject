"use client";

import type { RefObject } from "react";
import { Icon } from "@/components/Icon";
import { NotificationsMenu } from "./NotificationsMenu";
import { SystemDate } from "./SystemDate";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

type AppTopbarProps = {
  sidebarVisible: boolean;
  onToggleSidebar: () => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
};

export function AppTopbar({
  sidebarVisible,
  onToggleSidebar,
  toggleRef,
}: AppTopbarProps) {
  return (
    <header className="app-topbar">
      <div className="app-topbar-left">
        <button
          ref={toggleRef}
          className="icon-button app-menu-button"
          type="button"
          onClick={onToggleSidebar}
          aria-expanded={sidebarVisible}
          aria-controls="app-sidebar"
          aria-label={sidebarVisible ? "Ocultar navegación" : "Mostrar navegación"}
        >
          <Icon name="menu" />
        </button>
      </div>

      <div className="app-topbar-right">
        <SystemDate />
        <ThemeToggle />
        <NotificationsMenu />
        <span className="app-topbar-sep" aria-hidden="true" />
        <UserMenu />
      </div>
    </header>
  );
}
