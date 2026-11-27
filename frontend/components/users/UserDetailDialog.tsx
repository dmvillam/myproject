"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import type { DirectoryUser } from "@/data/users";
import { formatDate } from "@/lib/format";

type UserDetailDialogProps = {
  user: DirectoryUser | null;
  onClose: () => void;
};

export function UserDetailDialog({ user, onClose }: UserDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (user && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
      return;
    }

    if (!user && dialog.open) {
      dialog.close();
    }
  }, [user]);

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
      aria-labelledby="user-dialog-title"
    >
      {user ? (
        <div className="user-dialog-body">
          <header className="user-dialog-head">
            <h2 id="user-dialog-title">Datos del usuario</h2>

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

          <dl className="user-detail-grid">
            <div>
              <dt>ID</dt>
              <dd>{user.id}</dd>
            </div>
            <div>
              <dt>Nombre</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <span
                  className={`user-status ${
                    user.emailVerified ? "is-verified" : "is-pending"
                  }`}
                >
                  {user.emailVerified ? "Verificado" : "Pendiente"}
                </span>
              </dd>
            </div>
            <div>
              <dt>Alta</dt>
              <dd>
                <time dateTime={user.createdAt}>
                  {formatDate(user.createdAt)}
                </time>
              </dd>
            </div>
            <div>
              <dt>Última actualización</dt>
              <dd>
                <time dateTime={user.updatedAt}>
                  {formatDate(user.updatedAt)}
                </time>
              </dd>
            </div>
          </dl>

          <form method="dialog" className="user-dialog-actions">
            <button className="button button-primary" type="submit">
              Cerrar
            </button>
          </form>
        </div>
      ) : null}
    </dialog>
  );
}
