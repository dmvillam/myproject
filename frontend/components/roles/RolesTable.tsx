"use client";

import type { Role } from "@/lib/roles";
import { RoleRow } from "./RoleRow";

type RolesTableProps = {
  roles: Role[];
  canUpdate: boolean;
  canDelete: boolean;
  isRoot: boolean;
  onView: (role: Role) => void;
  onPermissions: (role: Role) => void;
  onDelete: (role: Role) => void;
};

export function RolesTable({
  roles,
  canUpdate,
  canDelete,
  isRoot,
  onView,
  onPermissions,
  onDelete,
}: RolesTableProps) {
  return (
    <div
      className="table-wrapper"
      role="region"
      aria-label="Listado de roles"
      tabIndex={0}
    >
      <table className="users-table roles-table">
        <caption className="sr-only">Roles disponibles en el panel</caption>

        <thead>
          <tr>
            <th scope="col" className="col-name">
              Nombre
            </th>
            <th scope="col" className="col-description">
              Descripción
            </th>
            <th scope="col" className="col-users">
              Usuarios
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
          {roles.map((role) => (
            <RoleRow
              key={role.id}
              role={role}
              canUpdate={canUpdate}
              canDelete={canDelete}
              isRoot={isRoot}
              onView={onView}
              onPermissions={onPermissions}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
