"use client";

import { Icon } from "@/components/Icon";
import { formatDate } from "@/lib/format";
import type { Role } from "@/lib/roles";

type RoleRowProps = {
  role: Role;
  onEdit: (role: Role) => void;
  onDelete: (role: Role) => void;
};

export function RoleRow({ role, onEdit, onDelete }: RoleRowProps) {
  const deleteDisabled = role.usersCount > 0;
  const deleteLabel = deleteDisabled
    ? "No puedes borrar un rol con usuarios asignados"
    : `Borrar el rol ${role.name}`;

  return (
    <tr>
      <th scope="row" className="col-name">
        {role.name}
      </th>

      <td className="col-description" data-label="Descripción">
        {role.description ? (
          role.description
        ) : (
          <span className="roles-description-empty">—</span>
        )}
      </td>

      <td className="col-users" data-label="Usuarios">
        {role.usersCount}
      </td>

      <td className="col-date" data-label="Alta">
        <time dateTime={role.createdAt}>{formatDate(role.createdAt)}</time>
      </td>

      <td className="col-actions" data-label="Acciones">
        <div className="user-actions">
          <button
            className="icon-button"
            type="button"
            onClick={() => onEdit(role)}
            aria-label={`Editar el rol ${role.name}`}
            title="Editar rol"
          >
            <Icon name="edit" size={17} />
          </button>

          <button
            className="icon-button"
            type="button"
            disabled={deleteDisabled}
            onClick={() => onDelete(role)}
            aria-label={deleteLabel}
            title={deleteLabel}
          >
            <Icon name="trash" size={17} />
          </button>
        </div>
      </td>
    </tr>
  );
}
