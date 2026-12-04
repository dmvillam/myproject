"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import {
  ApiError,
  getErrorMessage,
  getValidationErrors,
} from "@/lib/api";
import type { RoleOption } from "@/lib/roles";
import { createUser } from "@/lib/users";
import type { DirectoryUser } from "@/lib/users";
import { RoleSelect } from "./RoleSelect";

type RolesState = "loading" | "ready" | "error";

type FieldErrors = {
  name?: string;
  email?: string;
  role_id?: string;
  payload?: string;
};

type CreatedUser = {
  user: DirectoryUser;
  emailSent: boolean;
};

type UserCreateDialogProps = {
  roles: RoleOption[];
  rolesState: RolesState;
  rolesError: string | null;
  onRetryRoles: () => void;
  onClose: () => void;
  onCreated: (user: DirectoryUser, emailSent: boolean) => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UserCreateDialog({
  roles,
  rolesState,
  rolesError,
  onRetryRoles,
  onClose,
  onCreated,
}: UserCreateDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [roleTouched, setRoleTouched] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<CreatedUser | null>(null);

  const defaultRoleId =
    rolesState === "ready"
      ? roles.find(
          (role) => role.name.trim().toLowerCase() === "operario",
        )?.id
      : undefined;
  const effectiveRoleId = roleTouched
    ? roleId
    : defaultRoleId !== undefined
      ? String(defaultRoleId)
      : "";

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    dialog.showModal();
    requestAnimationFrame(() => nameRef.current?.focus());

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const handleCancel = (event: Event) => {
      event.preventDefault();

      if (!saving) {
        onClose();
      }
    };

    dialog.addEventListener("cancel", handleCancel);

    return () => dialog.removeEventListener("cancel", handleCancel);
  }, [onClose, saving]);

  function focusFirstError(errors: FieldErrors): void {
    if (errors.name) {
      nameRef.current?.focus();
      return;
    }

    if (errors.email) {
      emailRef.current?.focus();
      return;
    }

    if (errors.role_id) {
      document.getElementById("create-user-role")?.focus();
    }
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = "El nombre es obligatorio.";
    } else if (trimmedName.length > 255) {
      errors.name = "El nombre no puede superar los 255 caracteres.";
    }

    if (!trimmedEmail) {
      errors.email = "El correo es obligatorio.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = "El correo no tiene un formato válido.";
    } else if (trimmedEmail.length > 255) {
      errors.email = "El correo no tiene un formato válido.";
    }

    if (!effectiveRoleId) {
      errors.role_id = "El rol es obligatorio.";
    }

    return errors;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (saving) {
      return;
    }

    const errors = validate();

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstError(errors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSaving(true);

    try {
      const result = await createUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        roleId: Number(effectiveRoleId),
      });

      setCreated({
        user: result.user,
        emailSent: result.emailSent,
      });
      onCreated(result.user, result.emailSent);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        const server = getValidationErrors(cause);
        const mapped: FieldErrors = {};

        for (const key of ["name", "email", "role_id", "payload"] as const) {
          const message = server[key]?.[0];

          if (message) {
            mapped[key] = message;
          }
        }

        setFieldErrors(mapped);
        setFormError(mapped.payload ?? null);
        focusFirstError(mapped);
      } else if (cause instanceof ApiError && cause.status === 401) {
        setFormError("Tu sesión ha caducado. Vuelve a iniciar sesión.");
      } else if (cause instanceof ApiError && cause.status === 429) {
        setFormError("Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.");
      } else {
        setFormError(
          getErrorMessage(cause, "No se pudo crear el usuario. Inténtalo de nuevo."),
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="user-dialog"
      aria-labelledby="create-user-title"
    >
      <div className="user-dialog-body">
        <header className="user-dialog-head">
          <h2 id="create-user-title">
            {created ? "Usuario creado" : "Nuevo usuario"}
          </h2>

          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            disabled={saving}
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        {created ? (
          <div className="secret-once">
            {created.emailSent ? (
              <p>
                Enviamos una invitación a <strong>{created.user.email}</strong>.
                El usuario debe abrir el enlace para establecer su contraseña.
              </p>
            ) : (
              <p>
                La cuenta se creó correctamente, pero no pudimos enviar la
                invitación a <strong>{created.user.email}</strong>.
              </p>
            )}

            <dl className="secret-list">
              <div>
                <dt>Nombre</dt>
                <dd>{created.user.name}</dd>
              </div>
              <div>
                <dt>Correo</dt>
                <dd>{created.user.email}</dd>
              </div>
            </dl>

            {!created.emailSent ? (
              <p className="form-error-banner" role="alert">
                Pide al usuario que use «He olvidado mi contraseña» desde la
                pantalla de acceso o que root le restablezca la contraseña.
              </p>
            ) : null}

            {formError ? (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            ) : null}

            <div className="user-dialog-actions">
              <button
                className="button button-action"
                type="button"
                onClick={onClose}
              >
                Hecho
              </button>
            </div>
          </div>
        ) : (
          <form
            className="form-grid"
            noValidate
            aria-busy={saving}
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
          >
            <div className="form-field">
              <label className="form-label" htmlFor="create-user-name">
                Nombre
              </label>
              <input
                ref={nameRef}
                id="create-user-name"
                className="form-input"
                type="text"
                value={name}
                maxLength={255}
                autoComplete="off"
                aria-invalid={fieldErrors.name ? true : undefined}
                aria-describedby={
                  fieldErrors.name ? "create-user-name-error" : undefined
                }
                onChange={(event) => setName(event.target.value)}
              />
              {fieldErrors.name ? (
                <p className="form-error" id="create-user-name-error">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="create-user-email">
                Correo
              </label>
              <input
                ref={emailRef}
                id="create-user-email"
                className="form-input"
                type="email"
                value={email}
                maxLength={255}
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={
                  fieldErrors.email
                    ? "create-user-email-hint create-user-email-error"
                    : "create-user-email-hint"
                }
                onChange={(event) => setEmail(event.target.value)}
              />
              <p className="form-hint" id="create-user-email-hint">
                Enviaremos una invitación a este correo para que establezca su
                contraseña.
              </p>
              {fieldErrors.email ? (
                <p className="form-error" id="create-user-email-error">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <RoleSelect
              id="create-user-role"
              label="Rol"
              value={
                effectiveRoleId ? Number(effectiveRoleId) : ""
              }
              roles={roles}
              state={rolesState}
              error={fieldErrors.role_id ?? rolesError}
              placeholder="Selecciona un rol"
              allowEmpty
              onChange={(value) => {
                setRoleTouched(true);
                setRoleId(value === "" ? "" : String(value));
                setFieldErrors((current) => ({
                  ...current,
                  role_id: undefined,
                }));
              }}
              onRetry={onRetryRoles}
            />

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
                Cancelar
              </button>

              <button
                className="button button-action"
                type="submit"
                disabled={
                  saving || rolesState !== "ready" || !effectiveRoleId
                }
              >
                {saving ? "Creando…" : "Crear usuario"}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
