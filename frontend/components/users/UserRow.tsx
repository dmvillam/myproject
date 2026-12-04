"use client";

import { Icon } from "@/components/Icon";
import { USER_STATUS_IDS } from "@/lib/users";
import type { DirectoryUser } from "@/lib/users";
import { formatDate } from "@/lib/format";

type UserRowProps = {
  user: DirectoryUser;
  selected: boolean;
  isCurrentUser: boolean;
  canDelete: boolean;
  onSelect: (id: number) => void;
  onView: (user: DirectoryUser) => void;
  onDelete: (user: DirectoryUser) => void;
};

export function UserRow({
  user,
  selected,
  isCurrentUser,
  canDelete,
  onSelect,
  onView,
  onDelete,
}: UserRowProps) {
  const statusId =
    user.status?.id ??
    (user.emailVerified ? USER_STATUS_IDS.ACTIVE : USER_STATUS_IDS.PENDING);
  const statusLabel = user.status?.label ?? "Pendiente";
  const statusDescription =
    user.status?.description ??
    "El usuario debe comprobar su correo y establecer su contraseña.";
  const statusClass =
    statusId === USER_STATUS_IDS.INACTIVE
      ? "is-inactive"
      : statusId === USER_STATUS_IDS.PENDING
        ? "is-pending"
        : "is-verified";

  return (
    <tr>
      {canDelete ? (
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
      ) : null}

      <th scope="row" className="col-name">
        {user.name}
      </th>

      <td className="col-email" data-label="Correo">
        {user.email}
      </td>

      <td className="col-role" data-label="Rol">
        <span className={`user-role${user.role ? "" : " is-empty"}`}>
          {user.role?.name ?? "Sin rol"}
        </span>
      </td>

      <td className="col-status" data-label="Estado">
        <span
          className={`user-status ${statusClass}`}
          title={statusDescription}
          aria-label={`${statusLabel}: ${statusDescription}`}
        >
          {statusLabel}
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

          {canDelete ? (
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
          ) : null}
        </div>
      </td>
    </tr>
  );
}
