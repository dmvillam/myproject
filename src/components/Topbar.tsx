"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { navGroups } from "@/data/dashboard";

const THEME_KEY = "northstar:theme";

const navigation = navGroups.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.title })),
);

export function Topbar() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (window.localStorage.getItem(THEME_KEY) === "dark") {
      document.documentElement.dataset.theme = "dark";
    }
  }, []);

  useEffect(() => {
    if (!paletteOpen) return;
    inputRef.current?.focus();
  }, [paletteOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
      if (event.key === "Escape") {
        setPaletteOpen(false);
        document.documentElement.classList.remove("nav-open");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return navigation;
    return navigation.filter((item) =>
      `${item.label} ${item.group}`.toLowerCase().includes(term),
    );
  }, [query]);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    window.localStorage.setItem(THEME_KEY, next);
  }

  function toggleNav() {
    document.documentElement.classList.toggle("nav-open");
  }

  function closeNav() {
    document.documentElement.classList.remove("nav-open");
  }

  function closePalette() {
    setPaletteOpen(false);
    setQuery("");
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="icon-button menu-button"
          type="button"
          onClick={toggleNav}
          aria-label="Abrir navegación"
          aria-controls="navegacion"
        >
          <Icon name="menu" />
        </button>

        <button
          className="search-trigger"
          type="button"
          onClick={() => setPaletteOpen(true)}
          aria-label="Buscar en el workspace"
        >
          <Icon name="search" size={17} />
          <span>Buscar métricas, campañas…</span>
          <kbd>⌘K</kbd>
        </button>
      </div>

      <div className="topbar-right">
        <span className="date-pill">
          <Icon name="calendar" size={15} />
          1–30 nov 2026
        </span>

        <button
          className="icon-button theme-toggle"
          type="button"
          onClick={toggleTheme}
          aria-label="Cambiar entre tema claro y oscuro"
          title="Cambiar tema"
        >
          <Icon name="moon" className="theme-icon theme-icon-light" />
          <Icon name="sun" className="theme-icon theme-icon-dark" />
        </button>

        <button className="icon-button notification" type="button" aria-label="3 notificaciones sin leer">
          <Icon name="bell" />
          <span className="notification-dot" aria-hidden="true" />
        </button>

        <span className="topbar-sep" aria-hidden="true" />

        <div className="account compact">
          <span className="avatar" aria-hidden="true">
            MD
          </span>
          <span className="account-copy">
            <strong>Mara Duarte</strong>
            <small>Plan Scale</small>
          </span>
          <Icon name="chevronDown" size={14} />
        </div>
      </div>

      <button
        className="sidebar-backdrop"
        type="button"
        onClick={closeNav}
        aria-label="Cerrar navegación"
        tabIndex={-1}
      />

      {paletteOpen ? (
        <div
          className="palette-layer"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePalette();
          }}
        >
          <div className="palette" role="dialog" aria-modal="true" aria-label="Buscar en el workspace">
            <div className="palette-input">
              <Icon name="search" size={18} />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar vistas y métricas…"
                aria-label="Buscar vistas y métricas"
              />
              <kbd>Esc</kbd>
            </div>

            {results.length > 0 ? (
              <ul className="palette-results">
                {results.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      onClick={closePalette}
                      aria-current={item.active ? "page" : undefined}
                    >
                      <span className="palette-icon">
                        <Icon name={item.icon} size={17} />
                      </span>
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.group}</small>
                      </span>
                      <Icon name="arrowUpRight" size={15} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="palette-empty">
                No encontramos una vista para «{query.trim()}». Prueba con «campañas» o «retención».
              </p>
            )}

            <p className="palette-hint">
              <span>
                <kbd>Esc</kbd> para cerrar
              </span>
              <span>
                <kbd>⌘K</kbd> para abrir el buscador
              </span>
            </p>
          </div>
        </div>
      ) : null}
    </header>
  );
}
