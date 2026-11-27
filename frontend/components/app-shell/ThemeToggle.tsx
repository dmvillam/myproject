"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";

const THEME_KEY = "northstar:theme";

function subscribe(callback: () => void): () => void {
  if (typeof MutationObserver === "undefined") {
    return () => {};
  }

  const observer = new MutationObserver(callback);

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  return () => observer.disconnect();
}

function getSnapshot(): boolean {
  return document.documentElement.dataset.theme === "dark";
}

function getServerSnapshot(): boolean {
  return false;
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    let stored: string | null = null;

    try {
      stored = window.localStorage.getItem(THEME_KEY);
    } catch {
      stored = null;
    }

    if (stored === "dark" || stored === "light") {
      document.documentElement.dataset.theme = stored;
    }
  }, []);

  function toggleTheme(): void {
    const next =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = next;

    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Sin almacenamiento el tema sigue funcionando durante la sesión.
    }
  }

  return (
    <button
      className="icon-button theme-toggle app-theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-pressed={dark}
      aria-label="Cambiar entre tema claro y oscuro"
      title="Cambiar tema"
    >
      <Icon name="moon" className="theme-icon theme-icon-light" />
      <Icon name="sun" className="theme-icon theme-icon-dark" />
    </button>
  );
}
