"use client";

import { useEffect, useRef, useState } from "react";
import type { DirectoryUser } from "@/data/users";
import { UserDetailDialog } from "./UserDetailDialog";
import { UserRow } from "./UserRow";

type EditableField = "name" | "email";

type Editing = {
  userId: number;
  field: EditableField;
} | null;

type UsersTableProps = {
  initialUsers: DirectoryUser[];
};

export function UsersTable({ initialUsers }: UsersTableProps) {
  const [rows, setRows] = useState<DirectoryUser[]>(initialUsers);
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [editing, setEditing] = useState<Editing>(null);
  const [activeUser, setActiveUser] = useState<DirectoryUser | null>(null);
  const [notice, setNotice] = useState("");
  const selectAllRef = useRef<HTMLInputElement>(null);

  const allSelected = rows.length > 0 && selected.size === rows.length;
  const someSelected = selected.size > 0 && !allSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  function toggleAll(): void {
    setSelected(
      allSelected ? new Set<number>() : new Set(rows.map((user) => user.id)),
    );
  }

  function toggleOne(id: number): void {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  function startEdit(userId: number, field: EditableField): void {
    setNotice("");
    setEditing({ userId, field });
  }

  function commitEdit(
    userId: number,
    field: EditableField,
    raw: string,
  ): void {
    const value = raw.trim();

    if (!value) {
      setEditing(null);
      return;
    }

    setRows((current) =>
      current.map((user) => {
        if (user.id !== userId) {
          return user;
        }

        return field === "name"
          ? { ...user, name: value }
          : { ...user, email: value };
      }),
    );

    setNotice(field === "name" ? "Nombre actualizado." : "Correo actualizado.");
    setEditing(null);
  }

  function cancelEdit(): void {
    setEditing(null);
  }

  return (
    <section className="users-page" aria-labelledby="users-title">
      <header className="users-head">
        <div>
          <h1 id="users-title">Usuarios</h1>
          <p>Gestiona las cuentas con acceso al panel.</p>
        </div>

        <span className="users-count">{rows.length} usuarios</span>
      </header>

      <p className="sr-only" role="status" aria-live="polite">
        {notice}
      </p>

      <div
        className="table-wrapper"
        role="region"
        aria-label="Listado de usuarios"
        tabIndex={0}
      >
        <table className="users-table">
          <caption className="sr-only">
            Usuarios registrados en el panel
          </caption>

          <thead>
            <tr>
              <th scope="col" className="col-check">
                <label className="row-check">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Seleccionar todos los usuarios"
                  />
                </label>
              </th>
              <th scope="col" className="col-name">
                Nombre
              </th>
              <th scope="col" className="col-email">
                Correo
              </th>
              <th scope="col" className="col-status">
                Estado
              </th>
              <th scope="col" className="col-date">
                Alta
              </th>
              <th scope="col" className="col-actions">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.map((user) => (
              <UserRow
                key={user.id}
                user={user}
                selected={selected.has(user.id)}
                editingField={
                  editing?.userId === user.id ? editing.field : null
                }
                onSelect={toggleOne}
                onStartEdit={startEdit}
                onCommit={commitEdit}
                onCancel={cancelEdit}
                onView={setActiveUser}
              />
            ))}
          </tbody>
        </table>
      </div>

      <UserDetailDialog
        user={activeUser}
        onClose={() => setActiveUser(null)}
      />
    </section>
  );
}
