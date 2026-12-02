"use client";

import { useEffect, useRef } from "react";
import type { DirectoryUser } from "@/lib/users";
import { UserRow } from "./UserRow";

type EditableField = "name" | "email";

type UsersTableProps = {
  users: DirectoryUser[];
  selected: Set<number>;
  editing: { userId: number; field: EditableField } | null;
  currentUserId: number;
  allSelected: boolean;
  someSelected: boolean;
  onSelect: (id: number) => void;
  onToggleAll: () => void;
  onStartEdit: (id: number, field: EditableField) => void;
  onCommit: (
    id: number,
    field: EditableField,
    value: string,
  ) => Promise<void>;
  onCancel: () => void;
  onView: (user: DirectoryUser) => void;
  onDelete: (user: DirectoryUser) => void;
};

export function UsersTable({
  users,
  selected,
  editing,
  currentUserId,
  allSelected,
  someSelected,
  onSelect,
  onToggleAll,
  onStartEdit,
  onCommit,
  onCancel,
  onView,
  onDelete,
}: UsersTableProps) {
  const selectAllRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  return (
    <div
      className="table-wrapper"
      role="region"
      aria-label="Listado de usuarios"
      tabIndex={0}
    >
      <table className="users-table">
        <caption className="sr-only">Usuarios registrados en el panel</caption>

        <thead>
          <tr>
            <th scope="col" className="col-check">
              <label className="row-check">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleAll}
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
          {users.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              selected={selected.has(user.id)}
              editingField={
                editing?.userId === user.id ? editing.field : null
              }
              isCurrentUser={user.id === currentUserId}
              onSelect={onSelect}
              onStartEdit={onStartEdit}
              onCommit={onCommit}
              onCancel={onCancel}
              onView={onView}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
