"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import {
  ApiError,
  getErrorMessage,
  getValidationErrors,
} from "@/lib/api";
import { setPassword as setPasswordRequest } from "@/lib/password-set";
import styles from "../auth.module.css";

function fieldClass(error: string | null, withAction = false): string {
  return `${styles.input}${withAction ? ` ${styles.inputWithAction}` : ""}${
    error ? ` ${styles.inputError}` : ""
  }`;
}

export function SetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";
  const hasLink = token.length > 0 && email.length > 0;

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [invalidLink, setInvalidLink] = useState(false);
  const [success, setSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (success) {
      window.history.replaceState({}, "", "/password-set");
    }
  }, [success]);

  function validate(): boolean {
    let valid = true;

    if (!password) {
      setPasswordError("Escribe una contraseña nueva.");
      valid = false;
    } else if (password.length < 8) {
      setPasswordError("La contraseña debe tener al menos 8 caracteres.");
      valid = false;
    } else if (password.length > 255) {
      setPasswordError("La contraseña no puede superar los 255 caracteres.");
      valid = false;
    } else {
      setPasswordError(null);
    }

    if (!confirmation) {
      setConfirmationError("Repite la contraseña.");
      valid = false;
    } else if (confirmation !== password) {
      setConfirmationError("Las contraseñas no coinciden.");
      valid = false;
    } else {
      setConfirmationError(null);
    }

    return valid;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (submitting) {
      return;
    }

    if (!validate()) {
      if (!password || password.length < 8 || password.length > 255) {
        passwordRef.current?.focus();
      } else {
        confirmationRef.current?.focus();
      }

      return;
    }

    setFormError(null);
    setSubmitting(true);

    try {
      await setPasswordRequest({
        token,
        email,
        password,
        passwordConfirmation: confirmation,
      });

      setSuccess(true);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        const errors = getValidationErrors(cause);

        if (errors.token || errors.email) {
          setInvalidLink(true);
        } else if (errors.password?.[0]) {
          setPasswordError(errors.password[0]);
          passwordRef.current?.focus();
        } else {
          setFormError(
            getErrorMessage(cause, "Revisa los datos e inténtalo de nuevo."),
          );
        }
      } else if (cause instanceof ApiError && cause.status === 429) {
        setFormError("Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.");
      } else if (cause instanceof ApiError && cause.status === 419) {
        setFormError("La sesión ha caducado. Recarga la página e inténtalo de nuevo.");
      } else {
        setFormError(
          getErrorMessage(
            cause,
            "No se pudo conectar con el servidor. Inténtalo de nuevo.",
          ),
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div>
        <p className={styles.success} role="status">
          Contraseña establecida. Inicia sesión con tu nueva contraseña.
        </p>

        <Link className={styles.linkButton} href="/login">
          Ir a iniciar sesión
        </Link>
      </div>
    );
  }

  if (invalidLink || !hasLink) {
    return (
      <div className={styles.invalidLink}>
        <p className={styles.error} role="alert">
          El enlace no es válido o ha caducado. Solicita uno nuevo.
        </p>

        <Link className={styles.authLink} href="/forgot-password" autoFocus>
          Solicitar otro enlace
        </Link>
      </div>
    );
  }

  return (
    <form
      noValidate
      aria-busy={submitting}
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <div className={styles.field}>
        <div className={styles.control}>
          <Icon name="mail" size={15} className={styles.fieldIcon} />
          <input
            className={styles.input}
            type="email"
            value={email}
            readOnly
            aria-label="Correo electrónico"
            autoComplete="email"
          />
        </div>
      </div>

      <div className={styles.field}>
        <div className={styles.control}>
          <Icon name="lock" size={15} className={styles.fieldIcon} />
          <input
            ref={passwordRef}
            className={fieldClass(passwordError, true)}
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña nueva"
            aria-label="Contraseña nueva"
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={
              passwordError ? "set-password-error" : "set-password-hint"
            }
            autoComplete="new-password"
            autoFocus
            required
          />
          <button
            className={styles.reveal}
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={showPassword}
          >
            <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
          </button>
        </div>

        {passwordError ? (
          <p className={styles.fieldError} id="set-password-error">
            {passwordError}
          </p>
        ) : (
          <p className={styles.hint} id="set-password-hint">
            Mínimo 8 caracteres.
          </p>
        )}
      </div>

      <div className={styles.field}>
        <div className={styles.control}>
          <Icon name="lock" size={15} className={styles.fieldIcon} />
          <input
            ref={confirmationRef}
            className={fieldClass(confirmationError, true)}
            type={showPassword ? "text" : "password"}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder="Repite la contraseña"
            aria-label="Repite la contraseña"
            aria-invalid={confirmationError ? true : undefined}
            aria-describedby={
              confirmationError ? "set-confirmation-error" : undefined
            }
            autoComplete="new-password"
            required
          />
        </div>

        {confirmationError ? (
          <p className={styles.fieldError} id="set-confirmation-error">
            {confirmationError}
          </p>
        ) : null}
      </div>

      {formError ? (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      ) : null}

      <button className={styles.submitAction} type="submit" disabled={submitting}>
        {submitting ? "Guardando…" : "Establecer contraseña"}
      </button>

      <p className={styles.formActions}>
        <Link className={styles.authLink} href="/login">
          Volver a iniciar sesión
        </Link>
      </p>
    </form>
  );
}
