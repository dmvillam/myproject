"use client";

import { Icon } from "@/components/Icon";
import type { DirectoryUser } from "@/lib/users";
import { formatDate } from "@/lib/format";
import { InlineEdit } from "./InlineEdit";

type EditableField = "name" | "email";

type UserRowProps = {
  user: DirectoryUser;
  selected: boolean;
  editingField: EditableField | null;
  isCurrentUser: boolean;
  onSelect: (id: number) => void;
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

function CellButton({
  value,
  label,
  onEdit,
}: {
  value: string;
  label: string;
  onEdit: () => void;
}) {
  return (
    <button
      className="user-cell-button"
      type="button"
      aria-label={`${value}. ${label}`}
      title="Doble clic o Enter para editar"
      onDoubleClick={onEdit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          onEdit();
        }
      }}
    >
      {value}
    </button>
  );
}

export function UserRow({
  user,
  selected,
  editingField,
  isCurrentUser,
  onSelect,
  onStartEdit,
  onCommit,
  onCancel,
  onView,
  onDelete,
}: UserRowProps) {
  return (
    <tr>
      <td className="col-check">
        <label className="row-check">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(user.id)}
            aria-label={`Seleccionar a ${user.name}`}
          />
        </label>
      </td>

      <th scope="row" className="col-name">
        {editingField === "name" ? (
          <InlineEdit
            value={user.name}
            label={`Editar nombre de ${user.name}`}
            emptyMessage="El nombre no puede estar vacío."
            onSubmit={(value) => onCommit(user.id, "name", value)}
            onCancel={onCancel}
          />
        ) : (
          <CellButton
            value={user.name}
            label="Doble clic o Enter para editar el nombre"
            onEdit={() => onStartEdit(user.id, "name")}
          />
        )}
      </th>

      <td className="col-email" data-label="Correo">
        {editingField === "email" ? (
          <InlineEdit
            value={user.email}
            label={`Editar correo de ${user.name}`}
            emptyMessage="El correo no puede estar vacío."
            onSubmit={(value) => onCommit(user.id, "email", value)}
            onCancel={onCancel}
          />
        ) : (
          <CellButton
            value={user.email}
            label="Doble clic o Enter para editar el correo"
            onEdit={() => onStartEdit(user.id, "email")}
          />
        )}
      </td>

      <td className="col-status" data-label="Estado">
        <span
          className={`user-status ${
            user.emailVerified ? "is-verified" : "is-pending"
          }`}
        >
          {user.emailVerified ? "Verificado" : "Pendiente"}
        </span>
      </td>

      <td className="col-date" data-label="Alta">
        <time dateTime={user.createdAt}>{formatDate(user.createdAt)}</time>
      </td>

      <td className="col-actions" data-label="Acciones">
        <div className="user-actions">
          <button
            className="icon-button"
            type="button"
            onClick={() => onView(user)}
            aria-label={`Ver datos de ${user.name}`}
            title="Ver datos"
          >
            <Icon name="eye" size={17} />
          </button>

          <button
            className="icon-button"
            type="button"
            disabled={isCurrentUser}
            onClick={() => onDelete(user)}
            aria-label={
              isCurrentUser
                ? "No puedes borrar tu propia cuenta"
                : `Borrar a ${user.name}`
            }
            title={
              isCurrentUser
                ? "No puedes borrar tu propia cuenta"
                : "Borrar usuario"
            }
          >
            <Icon name="trash" size={17} />
          </button>
        </div>
      </td>
    </tr>
  );
}
