"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import {
  ApiError,
  getErrorMessage,
  getValidationErrors,
} from "@/lib/api";
import {
  createRole,
  updateRole,
} from "@/lib/roles";
import type { Role } from "@/lib/roles";

type FieldErrors = {
  name?: string;
  description?: string;
  payload?: string;
};

type RoleDialogProps = {
  mode: "create" | "edit";
  role?: Role;
  onClose: () => void;
  onSaved: (role: Role) => void;
  onMissing: () => void;
};

export function RoleDialog({
  mode,
  role,
  onClose,
  onSaved,
  onMissing,
}: RoleDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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

    if (errors.description) {
      descriptionRef.current?.focus();
    }
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();

    if (!trimmedName) {
      errors.name = "El nombre es obligatorio.";
    } else if (trimmedName.length > 100) {
      errors.name = "El nombre no puede superar los 100 caracteres.";
    }

    if (description.trim().length > 255) {
      errors.description = "La descripción no puede superar los 255 caracteres.";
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

    const input = {
      name: name.trim(),
      description: description.trim() || null,
    };

    try {
      const saved = mode === "create"
        ? await createRole(input)
        : await updateRole(role?.id ?? 0, input);

      onSaved(saved);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        const server = getValidationErrors(cause);
        const mapped: FieldErrors = {};

        for (const key of ["name", "description", "payload"] as const) {
          const message = server[key]?.[0];

          if (message) {
            mapped[key] = message;
          }
        }

        setFieldErrors(mapped);
        setFormError(mapped.payload ?? null);
        focusFirstError(mapped);
      } else if (cause instanceof ApiError && cause.status === 404) {
        onMissing();
      } else if (cause instanceof ApiError && cause.status === 401) {
        setFormError("Tu sesión ha caducado. Vuelve a iniciar sesión.");
      } else {
        setFormError(
          getErrorMessage(
            cause,
            "No se pudo guardar el rol. Inténtalo de nuevo.",
          ),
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
      aria-labelledby="role-dialog-title"
    >
      <div className="user-dialog-body">
        <header className="user-dialog-head">
          <h2 id="role-dialog-title">
            {mode === "create" ? "Nuevo rol" : "Editar rol"}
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

        <form
          className="form-grid"
          noValidate
          aria-busy={saving}
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
        >
          <div className="form-field">
            <label className="form-label" htmlFor="role-name">
              Nombre
            </label>
            <input
              ref={nameRef}
              id="role-name"
              className="form-input"
              type="text"
              value={name}
              maxLength={100}
              autoComplete="off"
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={fieldErrors.name ? "role-name-error" : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            {fieldErrors.name ? (
              <p className="form-error" id="role-name-error">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="role-description">
              Descripción
            </label>
            <textarea
              ref={descriptionRef}
              id="role-description"
              className="form-input role-textarea"
              value={description}
              maxLength={255}
              rows={4}
              aria-invalid={fieldErrors.description ? true : undefined}
              aria-describedby={
                fieldErrors.description
                  ? "role-description-hint role-description-error"
                  : "role-description-hint"
              }
              onChange={(event) => setDescription(event.target.value)}
            />
            <p className="form-hint" id="role-description-hint">
              La descripción es opcional.
            </p>
            {fieldErrors.description ? (
              <p className="form-error" id="role-description-error">
                {fieldErrors.description}
              </p>
            ) : null}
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
              Cancelar
            </button>

            <button
              className="button button-action"
              type="submit"
              disabled={saving}
            >
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
