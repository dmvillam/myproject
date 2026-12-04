"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { formatDate } from "@/lib/format";
import type { Role } from "@/lib/roles";

type RoleViewDialogProps = {
  role: Role | null;
  canUpdate: boolean;
  onClose: () => void;
  onEdit: (role: Role) => void;
};

export function RoleViewDialog({
  role,
  canUpdate,
  onClose,
  onEdit,
}: RoleViewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (role && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
      return;
    }

    if (!role && dialog.open) {
      dialog.close();
    }
  }, [role]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const handleClose = () => onClose();

    dialog.addEventListener("close", handleClose);

    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="user-dialog"
      aria-labelledby="role-view-title"
    >
      {role ? (
        <div className="user-dialog-body">
          <header className="user-dialog-head">
            <h2 id="role-view-title">Detalle del rol</h2>

            <form method="dialog">
              <button
                className="icon-button"
                type="submit"
                aria-label="Cerrar"
                data-autofocus
              >
                <Icon name="close" size={18} />
              </button>
            </form>
          </header>

          <dl className="user-detail-grid role-view-grid">
            <div>
              <dt>ID</dt>
              <dd>{role.id}</dd>
            </div>
            <div>
              <dt>Nombre</dt>
              <dd>{role.name}</dd>
            </div>
            <div>
              <dt>Descripción</dt>
              <dd>{role.description ?? "—"}</dd>
            </div>
            <div>
              <dt>Usuarios</dt>
              <dd>{role.usersCount}</dd>
            </div>
            <div>
              <dt>Alta</dt>
              <dd>
                <time dateTime={role.createdAt}>
                  {formatDate(role.createdAt)}
                </time>
              </dd>
            </div>
            <div>
              <dt>Última actualización</dt>
              <dd>
                <time dateTime={role.updatedAt}>
                  {formatDate(role.updatedAt)}
                </time>
              </dd>
            </div>
          </dl>

          <div className="user-dialog-actions">
            {canUpdate ? (
              <button
                className="button button-ghost"
                type="button"
                onClick={() => onEdit(role)}
              >
                <Icon name="edit" size={15} />
                Editar
              </button>
            ) : null}

            <form method="dialog">
              <button className="button button-action" type="submit">
                Cerrar
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
