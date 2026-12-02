"use client";

import { PER_PAGE_OPTIONS } from "@/lib/users";
import type { PerPage, UsersMeta } from "@/lib/users";

type UsersPaginationProps = {
  meta: UsersMeta;
  page: number;
  perPage: PerPage;
  onPage: (page: number) => void;
  onPerPage: (perPage: PerPage) => void;
};

function isPerPage(value: number): value is PerPage {
  return (PER_PAGE_OPTIONS as readonly number[]).includes(value);
}

function pageWindow(current: number, last: number): Array<number | "ellipsis"> {
  const pages = [1, current - 1, current, current + 1, last]
    .filter((page) => page >= 1 && page <= last)
    .sort((a, b) => a - b);

  const result: Array<number | "ellipsis"> = [];
  let previous = 0;

  for (const page of pages) {
    if (previous > 0 && page - previous > 1) {
      result.push("ellipsis");
    }

    if (!result.includes(page)) {
      result.push(page);
    }

    previous = page;
  }

  return result;
}

export function UsersPagination({
  meta,
  page,
  perPage,
  onPage,
  onPerPage,
}: UsersPaginationProps) {
  const range =
    meta.from === null || meta.to === null
      ? "Sin resultados"
      : `Mostrando ${meta.from}–${meta.to} de ${meta.total}`;

  return (
    <footer className="users-pagination">
      <p className="users-range">{range}</p>

      <nav className="users-pagination-nav" aria-label="Paginación de usuarios">
        <button
          className="pagination-page"
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          Anterior
        </button>

        {pageWindow(page, meta.lastPage).map((item, index) =>
          item === "ellipsis" ? (
            <span className="pagination-ellipsis" key={`ellipsis-${index}`}>
              …
            </span>
          ) : (
            <button
              className={`pagination-page${item === page ? " is-current" : ""}`}
              type="button"
              key={item}
              aria-label={`Ir a la página ${item}`}
              aria-current={item === page ? "page" : undefined}
              disabled={item === page}
              onClick={() => onPage(item)}
            >
              {item}
            </button>
          ),
        )}

        <button
          className="pagination-page"
          type="button"
          disabled={page >= meta.lastPage}
          onClick={() => onPage(page + 1)}
        >
          Siguiente
        </button>
      </nav>

      <label className="users-per-page">
        Usuarios por página
        <select
          value={perPage}
          onChange={(event) => {
            const value = Number(event.target.value);

            if (isPerPage(value)) {
              onPerPage(value);
            }
          }}
        >
          {PER_PAGE_OPTIONS.map((option) => (
            <option value={option} key={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    </footer>
  );
}
