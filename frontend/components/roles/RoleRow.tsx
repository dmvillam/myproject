"use client";

import { Icon } from "@/components/Icon";
import { formatDate } from "@/lib/format";
import type { Role } from "@/lib/roles";

type RoleRowProps = {
  role: Role;
  canUpdate: boolean;
  canDelete: boolean;
  onView: (role: Role) => void;
  onPermissions: (role: Role) => void;
  onDelete: (role: Role) => void;
};

export function RoleRow({
  role,
  canUpdate,
  canDelete,
  onView,
  onPermissions,
  onDelete,
}: RoleRowProps) {
  const isAdministrator = role.id === 1;
  const deleteDisabled = isAdministrator || role.usersCount > 0;
  const deleteHint = isAdministrator
    ? "El rol Administrador no se puede borrar."
    : role.usersCount === 1
      ? "Hay 1 usuario con este rol"
      : `Hay ${role.usersCount} usuarios con este rol`;
  const deleteLabel = deleteDisabled
    ? deleteHint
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
        <div className="user-actions role-actions">
          <button
            className="icon-button"
            type="button"
            onClick={() => onView(role)}
            aria-label={`Ver el rol ${role.name}`}
            title="Ver detalle"
          >
            <Icon name="eye" size={17} />
          </button>

          {canUpdate ? (
            <button
              className="icon-button"
              type="button"
              onClick={() => onPermissions(role)}
              aria-label={`Configurar permisos del rol ${role.name}`}
              title="Permisos"
            >
              <Icon name="lock" size={17} />
            </button>
          ) : null}

          {canDelete ? (
            <button
              className={`icon-button action-tooltip${
                deleteDisabled ? " is-disabled" : ""
              }`}
              type="button"
              aria-disabled={deleteDisabled || undefined}
              aria-label={deleteLabel}
              aria-describedby={
                deleteDisabled ? `role-delete-hint-${role.id}` : undefined
              }
              data-tooltip={deleteDisabled ? deleteHint : undefined}
              onClick={() => {
                if (!deleteDisabled) {
                  onDelete(role);
                }
              }}
            >
              <Icon name="trash" size={17} />
            </button>
          ) : null}

          {canDelete && deleteDisabled ? (
            <span className="sr-only" id={`role-delete-hint-${role.id}`}>
              {deleteHint}
            </span>
          ) : null}
        </div>
      </td>
    </tr>
  );
}
