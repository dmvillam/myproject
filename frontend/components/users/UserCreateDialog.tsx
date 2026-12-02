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
import { createUser } from "@/lib/users";
import type { DirectoryUser } from "@/lib/users";

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  payload?: string;
};

type CreatedUser = {
  user: DirectoryUser;
  password: string;
};

type UserCreateDialogProps = {
  onClose: () => void;
  onCreated: (user: DirectoryUser) => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UserCreateDialog({
  onClose,
  onCreated,
}: UserCreateDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<CreatedUser | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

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

    if (errors.password) {
      passwordRef.current?.focus();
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

    if (password && password.length < 8) {
      errors.password = "La contraseña debe tener al menos 8 caracteres.";
    } else if (password.length > 255) {
      errors.password = "La contraseña no puede superar los 255 caracteres.";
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
        password: password || undefined,
      });

      setCreated({
        user: result.user,
        password: result.generatedPassword ?? password,
      });
      setCopied(null);
      onCreated(result.user);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        const server = getValidationErrors(cause);
        const mapped: FieldErrors = {};

        for (const key of ["name", "email", "password", "payload"] as const) {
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

  function generate(): void {
    try {
      setPassword(generatePassword(16));
      setShowPassword(true);
      setFieldErrors((current) => ({ ...current, password: undefined }));
    } catch (cause) {
      setFormError(
        cause instanceof Error
          ? cause.message
          : "No se pudo generar la contraseña. Escríbela manualmente.",
      );
    }
  }

  async function copy(value: string, key: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
    } catch {
      setFormError("No se pudo copiar. Selecciona el texto manualmente.");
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
            <p>
              Guarda estas credenciales ahora. La contraseña no se volverá a
              mostrar.
            </p>

            <dl className="secret-list">
              <div>
                <dt>Nombre</dt>
                <dd>{created.user.name}</dd>
              </div>
              <div>
                <dt>Correo</dt>
                <dd>{created.user.email}</dd>
              </div>
              <div>
                <dt>Contraseña</dt>
                <dd>
                  <code className="secret-value">{created.password}</code>
                </dd>
              </div>
            </dl>

            <div className="secret-actions">
              <button
                className="button button-ghost"
                type="button"
                onClick={() => void copy(created.password, "password")}
              >
                <Icon name="copy" size={15} />
                Copiar contraseña
              </button>

              <button
                className="button button-ghost"
                type="button"
                onClick={() =>
                  void copy(
                    `${created.user.email}\n${created.password}`,
                    "both",
                  )
                }
              >
                <Icon name="copy" size={15} />
                Copiar correo y contraseña
              </button>
            </div>

            {copied ? (
              <p className="form-hint" role="status">
                Copiado.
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
                  fieldErrors.email ? "create-user-email-error" : undefined
                }
                onChange={(event) => setEmail(event.target.value)}
              />
              {fieldErrors.email ? (
                <p className="form-error" id="create-user-email-error">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="create-user-password">
                Contraseña <span className="form-hint">(opcional)</span>
              </label>

              <div className="password-input">
                <input
                  ref={passwordRef}
                  id="create-user-password"
                  className="form-input"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  maxLength={255}
                  autoComplete="new-password"
                  aria-invalid={fieldErrors.password ? true : undefined}
                  aria-describedby={
                    fieldErrors.password
                      ? "create-user-password-hint create-user-password-error"
                      : "create-user-password-hint"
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
                  onClick={() => void copy(password, "field")}
                >
                  <Icon name="copy" size={14} />
                  Copiar
                </button>
              </div>

              <p className="form-hint" id="create-user-password-hint">
                Mínimo 8 caracteres. Si lo dejas vacío, se generará una y se
                mostrará al crear el usuario.
              </p>

              {fieldErrors.password ? (
                <p className="form-error" id="create-user-password-error">
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            {formError ? (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            ) : null}

            {copied === "field" ? (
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
                {saving ? "Creando…" : "Crear usuario"}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
