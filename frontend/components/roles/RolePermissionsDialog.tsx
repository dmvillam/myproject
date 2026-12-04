"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import {
  ApiError,
  getErrorMessage,
  getValidationErrors,
} from "@/lib/api";
import {
  getRolePermissions,
  permissionKey,
  updateRolePermissions,
} from "@/lib/permissions";
import type { RolePermissions } from "@/lib/permissions";
import { ROOT_ROLE_ID } from "@/lib/roles";
import type { Role } from "@/lib/roles";

type LoadState = "loading" | "ready" | "error";

type RolePermissionsDialogProps = {
  role: Role | null;
  onClose: () => void;
  onSaved: (permissions: RolePermissions) => void;
  onMissing: () => void;
};

export function RolePermissionsDialog({
  role,
  onClose,
  onSaved,
  onMissing,
}: RolePermissionsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [state, setState] = useState<LoadState>("loading");
  const [data, setData] = useState<RolePermissions | null>(null);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (roleId: number): Promise<void> => {
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    setState("loading");
    setLoadError(null);
    setFormError(null);

    try {
      const permissions = await getRolePermissions(roleId, controller.signal);

      if (controller.signal.aborted) {
        return;
      }

      setData(permissions);
      setSelected(new Set(permissions.permissions));
      setState("ready");
    } catch (cause) {
      if (controller.signal.aborted) {
        return;
      }

      setLoadError(
        getErrorMessage(
          cause,
          "No se pudieron cargar los permisos del rol.",
        ),
      );
      setState("error");
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (role && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }

    if (!role && dialog.open) {
      dialog.close();
    }
  }, [role]);

  useEffect(() => {
    if (!role) {
      return;
    }

    let active = true;

    queueMicrotask(() => {
      if (active) {
        void load(role.id);
      }
    });

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [load, role]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const handleClose = () => onClose();

    dialog.addEventListener("close", handleClose);

    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  function toggle(permission: string): void {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(permission)) {
        next.delete(permission);
      } else {
        next.add(permission);
      }

      return next;
    });
  }

  async function save(): Promise<void> {
    if (!role || !data || saving) {
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const disabled = new Set(data.disabled);
      const permissions = [...selected].filter(
        (permission) => !disabled.has(permission),
      );
      const saved = await updateRolePermissions(role.id, permissions);

      onSaved(saved);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        const errors = getValidationErrors(cause);
        const first = Object.values(errors)[0]?.[0];

        setFormError(first ?? "Revisa los permisos seleccionados.");
      } else if (cause instanceof ApiError && cause.status === 404) {
        onMissing();
      } else if (cause instanceof ApiError && cause.status === 401) {
        setFormError("Tu sesión ha caducado. Vuelve a iniciar sesión.");
      } else {
        setFormError(
          getErrorMessage(
            cause,
            "No se pudieron guardar los permisos. Inténtalo de nuevo.",
          ),
        );
      }
    } finally {
      setSaving(false);
    }
  }

  const readOnly = role?.id === ROOT_ROLE_ID;

  return (
    <dialog
      ref={dialogRef}
      className="user-dialog permissions-dialog"
      aria-labelledby="permissions-dialog-title"
    >
      {role ? (
        <div className="user-dialog-body">
          <header className="user-dialog-head">
            <div>
              <h2 id="permissions-dialog-title">Permisos del rol</h2>
              <p className="form-hint">{role.name}</p>
            </div>

            <form method="dialog">
              <button
                className="icon-button"
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                data-autofocus
                disabled={saving}
              >
                <Icon name="close" size={18} />
              </button>
            </form>
          </header>

          {state === "loading" ? (
            <div className="users-loading" role="status" aria-live="polite">
              <span className="skeleton-row" />
              <span className="skeleton-row" />
              <span className="sr-only">Cargando permisos…</span>
            </div>
          ) : null}

          {state === "error" ? (
            <div className="users-error" role="alert">
              <p>{loadError ?? "No se pudieron cargar los permisos."}</p>
              <button
                className="button button-action"
                type="button"
                onClick={() => {
                  void load(role.id);
                }}
              >
                Reintentar
              </button>
            </div>
          ) : null}

          {state === "ready" && data ? (
            <>
              {readOnly ? (
                <p className="permissions-admin-note">
                  El rol root siempre tiene todos los permisos habilitados.
                </p>
              ) : null}

              <div className="permissions-matrix" role="region" aria-label="Matriz de permisos">
                <table className="permissions-table">
                  <caption className="sr-only">
                    Permisos del rol {role.name} por módulo y acción
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Módulo</th>
                      {data.headers.map((header) => (
                        <th scope="col" key={header.id}>
                          {header.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.modules
                      .filter((module) => module.relativeHref !== null)
                      .map((module) => (
                        <tr key={module.id}>
                          <th scope="row">{module.name}</th>
                          {data.headers.map((header) => {
                            const key = permissionKey(
                              module.path,
                              header.key,
                            );
                            const disabled = data.disabled.includes(key);
                            const descriptionId = `permission-desc-${module.id}-${header.id}`;
                            const checked =
                              !disabled && selected.has(key);

                            return (
                              <td
                                key={header.key}
                                className={
                                  disabled
                                    ? "permissions-cell-disabled"
                                    : undefined
                                }
                                data-label={header.name}
                              >
                                <label className="permissions-check">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={disabled || saving || readOnly}
                                    aria-label={`${header.name} en ${module.name}`}
                                    aria-describedby={descriptionId}
                                    onChange={() => toggle(key)}
                                  />
                                  <span className="sr-only" id={descriptionId}>
                                    {header.description ??
                                      "Sin descripción adicional."}
                                  </span>
                                  {disabled ? (
                                    <span className="permissions-cell-note">
                                      No aplica
                                    </span>
                                  ) : null}
                                </label>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {formError ? (
                <p className="form-error-banner" role="alert">
                  {formError}
                </p>
              ) : null}

              <div className="user-dialog-actions">
                <button
                  className="button button-ghost"
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                >
                  Cerrar
                </button>

                {!readOnly ? (
                  <button
                    className="button button-action"
                    type="button"
                    onClick={() => {
                      void save();
                    }}
                    disabled={saving}
                  >
                    {saving ? "Guardando…" : "Guardar"}
                  </button>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
