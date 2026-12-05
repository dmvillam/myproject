"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { getErrorMessage } from "@/lib/api";
import { ROOT_ROLE_ID } from "@/lib/roles";
import type { RoleOption } from "@/lib/roles";
import { USER_STATUS_IDS } from "@/lib/users";
import type { DirectoryUser, EditableUserField } from "@/lib/users";
import { formatDate } from "@/lib/format";
import { InlineEdit } from "./InlineEdit";
import { RoleSelect } from "./RoleSelect";

type RolesState = "loading" | "ready" | "error";

type UserDetailDialogProps = {
  user: DirectoryUser | null;
  roles: RoleOption[];
  rolesState: RolesState;
  rolesError: string | null;
  onRetryRoles: () => void;
  readOnly?: boolean;
  canChangeStatus?: boolean;
  canResendInvitation?: boolean;
  roleLocked?: boolean;
  onClose: () => void;
  onResendInvitation: () => Promise<void>;
  onStatusChange: (active: boolean) => Promise<void>;
  onUpdate: (
    id: number,
    field: EditableUserField,
    value: string,
  ) => Promise<void>;
};

function EditableValue({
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
      className="user-detail-value"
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

export function UserDetailDialog({
  user,
  roles,
  rolesState,
  rolesError,
  onRetryRoles,
  readOnly = false,
  canChangeStatus = false,
  canResendInvitation = false,
  roleLocked = false,
  onClose,
  onResendInvitation,
  onStatusChange,
  onUpdate,
}: UserDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editingField, setEditingField] = useState<EditableUserField | null>(
    null,
  );
  const [roleSaving, setRoleSaving] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [resendSaving, setResendSaving] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);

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

    const handleClose = () => {
      setEditingField(null);
      setRoleError(null);
      setStatusError(null);
      setResendError(null);
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  async function saveField(
    field: EditableUserField,
    value: string,
  ): Promise<void> {
    if (!user) {
      return;
    }

    await onUpdate(user.id, field, value);
    setEditingField(null);
  }

  async function changeStatus(active: boolean): Promise<void> {
    if (!user || statusSaving) {
      return;
    }

    setStatusSaving(true);
    setStatusError(null);

    try {
      await onStatusChange(active);
    } catch (cause) {
      setStatusError(
        getErrorMessage(cause, "No se pudo cambiar el estado del usuario."),
      );
    } finally {
      setStatusSaving(false);
    }
  }

  async function resendInvitation(): Promise<void> {
    if (!user || resendSaving) {
      return;
    }

    setResendSaving(true);
    setResendError(null);

    try {
      await onResendInvitation();
    } catch (cause) {
      setResendError(
        getErrorMessage(cause, "No se pudo reenviar la solicitud."),
      );
    } finally {
      setResendSaving(false);
    }
  }

  async function saveRole(value: number | ""): Promise<void> {
    if (!user || value === "") {
      return;
    }

    setRoleSaving(true);
    setRoleError(null);

    try {
      await onUpdate(user.id, "role_id", String(value));
    } catch (cause) {
      setRoleError(
        getErrorMessage(cause, "No se pudo actualizar el rol. Inténtalo de nuevo."),
      );
    } finally {
      setRoleSaving(false);
    }
  }

  const statusId =
    user?.status?.id ??
    (user?.emailVerified ? USER_STATUS_IDS.ACTIVE : USER_STATUS_IDS.PENDING);
  const statusOn = statusId !== USER_STATUS_IDS.INACTIVE;
  const statusLabel = user?.status?.label ?? "Pendiente";
  const statusDescription =
    user?.status?.description ??
    "El usuario debe comprobar su correo y establecer su contraseña.";
  const statusClass =
    statusId === USER_STATUS_IDS.INACTIVE
      ? "is-inactive"
      : statusId === USER_STATUS_IDS.PENDING
        ? "is-pending"
        : "is-verified";
  const statusLocked = user?.role?.id === ROOT_ROLE_ID;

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
              <dd>
                {readOnly ? (
                  user.name
                ) : editingField === "name" ? (
                  <InlineEdit
                    value={user.name}
                    label={`Editar nombre de ${user.name}`}
                    emptyMessage="El nombre no puede estar vacío."
                    onSubmit={(value) => saveField("name", value)}
                    onCancel={() => setEditingField(null)}
                  />
                ) : (
                  <EditableValue
                    value={user.name}
                    label="Doble clic o Enter para editar el nombre"
                    onEdit={() => setEditingField("name")}
                  />
                )}
              </dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>
                {readOnly ? (
                  user.email
                ) : editingField === "email" ? (
                  <InlineEdit
                    value={user.email}
                    label={`Editar correo de ${user.name}`}
                    emptyMessage="El correo no puede estar vacío."
                    onSubmit={(value) => saveField("email", value)}
                    onCancel={() => setEditingField(null)}
                  />
                ) : (
                  <EditableValue
                    value={user.email}
                    label="Doble clic o Enter para editar el correo"
                    onEdit={() => setEditingField("email")}
                  />
                )}
              </dd>
            </div>
            <div>
              <dt>Rol</dt>
              <dd>
                {readOnly || roleLocked ? (
                  <div className="user-role-readonly">
                    <span>{user.role?.name ?? "Sin rol"}</span>
                    {roleLocked ? (
                      <p className="form-hint">
                        Solo el rol root puede cambiar el rol de esta cuenta.
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <RoleSelect
                    id="detail-user-role"
                    label="Rol del usuario"
                    value={user.role?.id ?? ""}
                    roles={roles}
                    state={rolesState}
                    error={roleError ?? rolesError}
                    disabled={roleSaving}
                    placeholder="Sin rol"
                    allowEmpty={user.role === null}
                    onChange={(value) => {
                      void saveRole(value);
                    }}
                    onRetry={onRetryRoles}
                  />
                )}
              </dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <div className="user-status-control">
                  <span
                    className={`user-status ${statusClass}`}
                    title={statusDescription}
                    aria-label={`${statusLabel}: ${statusDescription}`}
                  >
                    {statusLabel}
                  </span>

                  {canChangeStatus ? (
                    <label className="status-switch">
                      <input
                        type="checkbox"
                        role="switch"
                        checked={statusOn}
                        disabled={statusSaving || statusLocked}
                        aria-label="Permitir acceso al usuario"
                        onChange={(event) => {
                          void changeStatus(event.target.checked);
                        }}
                      />
                      <span className="status-switch-track" aria-hidden="true">
                        <span className="status-switch-thumb" />
                      </span>
                    </label>
                  ) : null}
                </div>

                {statusLocked ? (
                  <p className="form-hint">
                    El usuario root no se puede inhabilitar.
                  </p>
                ) : null}

                {statusError ? (
                  <p className="form-error" role="alert">
                    {statusError}
                  </p>
                ) : null}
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

          <p className="user-detail-hint">
            {readOnly
              ? "Solo lectura. Tu rol no incluye el permiso Editar."
              : "Doble clic sobre el nombre o el correo para editarlos. El rol se guarda al seleccionarlo."}
          </p>

          {resendError ? (
            <p className="form-error" role="alert">
              {resendError}
            </p>
          ) : null}

          <div className="user-dialog-actions">
            {!readOnly &&
            canResendInvitation &&
            statusId === USER_STATUS_IDS.PENDING ? (
              <button
                className="button button-ghost"
                type="button"
                onClick={() => {
                  void resendInvitation();
                }}
                disabled={resendSaving}
              >
                <Icon name="mail" size={15} />
                {resendSaving ? "Enviando…" : "Reenviar solicitud"}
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
