"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import {
  ApiError,
  getErrorMessage,
  getValidationErrors,
} from "@/lib/api";
import { generatePassword } from "@/lib/password";
import { resetUserPassword } from "@/lib/users";
import type { DirectoryUser } from "@/lib/users";

type UserPasswordDialogProps = {
  user: DirectoryUser;
  onClose: () => void;
  onSaved: (emailSent: boolean) => void;
  onMissing: () => void;
};

export function UserPasswordDialog({
  user,
  onClose,
  onSaved,
  onMissing,
}: UserPasswordDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    dialog.showModal();
    requestAnimationFrame(() => passwordRef.current?.focus());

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

  function validate(): string | null {
    if (!password) {
      return "Escribe una contraseña nueva.";
    }

    if (password.length < 8) {
      return "La contraseña debe tener al menos 8 caracteres.";
    }

    if (password.length > 255) {
      return "La contraseña no puede superar los 255 caracteres.";
    }

    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (saving) {
      return;
    }

    const error = validate();

    if (error) {
      setFieldError(error);
      passwordRef.current?.focus();
      return;
    }

    setFieldError(null);
    setFormError(null);
    setSaving(true);

    try {
      const result = await resetUserPassword(user.id, password);
      onSaved(result.emailSent);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        const server = getValidationErrors(cause);
        const message = server.password?.[0];

        if (message) {
          setFieldError(message);
        } else {
          setFormError(
            getErrorMessage(cause, "No se pudo cambiar la contraseña."),
          );
        }

        passwordRef.current?.focus();
      } else if (cause instanceof ApiError && cause.status === 404) {
        onMissing();
      } else if (cause instanceof ApiError && cause.status === 401) {
        setFormError("Tu sesión ha caducado. Vuelve a iniciar sesión.");
      } else if (cause instanceof ApiError && cause.status === 429) {
        setFormError("Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.");
      } else {
        setFormError(
          getErrorMessage(
            cause,
            "No se pudo cambiar la contraseña. Inténtalo de nuevo.",
          ),
        );
      }
    } finally {
      setSaving(false);
    }
  }

  function generate(): void {
    try {
      setPassword(generatePassword(16));
      setShowPassword(true);
      setFieldError(null);
    } catch (cause) {
      setFormError(
        cause instanceof Error
          ? cause.message
          : "No se pudo generar la contraseña. Escríbela manualmente.",
      );
    }
  }

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setFormError("No se pudo copiar. Selecciona el texto manualmente.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="user-dialog"
      aria-labelledby="user-password-title"
    >
      <div className="user-dialog-body">
        <header className="user-dialog-head">
          <h2 id="user-password-title">Restablecer contraseña</h2>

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
          <p>
            Solo el rol root puede restablecer contraseñas. Escribe una
            contraseña nueva para <strong>{user.name}</strong>; se enviará a su
            correo.
          </p>

            <div className="form-field">
              <label className="form-label" htmlFor="user-password">
                Contraseña nueva
              </label>

              <div className="password-input">
                <input
                  ref={passwordRef}
                  id="user-password"
                  className="form-input"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  maxLength={255}
                  autoComplete="new-password"
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={
                    fieldError ? "user-password-hint user-password-error" : "user-password-hint"
                  }
                  onChange={(event) => setPassword(event.target.value)}
                />

                <button
                  className="icon-text-button"
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  aria-pressed={showPassword}
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} size={15} />
                </button>
              </div>

              <div className="password-actions">
                <button
                  className="icon-text-button"
                  type="button"
                  onClick={generate}
                >
                  <Icon name="bolt" size={14} />
                  Generar
                </button>

                <button
                  className="icon-text-button"
                  type="button"
                  disabled={!password}
                  onClick={() => void copy()}
                >
                  <Icon name="copy" size={14} />
                  Copiar
                </button>
              </div>

              <p className="form-hint" id="user-password-hint">
                Mínimo 8 caracteres. Se revocarán las sesiones persistentes del
                usuario y la nueva contraseña se enviará por correo.
              </p>

              {fieldError ? (
                <p className="form-error" id="user-password-error">
                  {fieldError}
                </p>
              ) : null}
            </div>

            {formError ? (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            ) : null}

            {copied ? (
              <p className="form-hint" role="status">
                Contraseña copiada.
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
                {saving ? "Guardando…" : "Restablecer contraseña"}
              </button>
            </div>
          </form>
      </div>
    </dialog>
  );
}
