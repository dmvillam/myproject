"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import {
  ApiError,
  getErrorMessage,
  getValidationErrors,
} from "@/lib/api";
import { requestPasswordReset } from "@/lib/password-reset";
import styles from "../auth.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GENERIC_MESSAGE =
  "Si el correo está registrado, recibirás un enlace para restablecer la contraseña.";

export function ForgotPasswordForm() {
  const emailRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState(GENERIC_MESSAGE);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const trimmed = email.trim();

    if (!trimmed) {
      setFieldError("Escribe tu correo.");
      emailRef.current?.focus();
      return;
    }

    if (!EMAIL_PATTERN.test(trimmed)) {
      setFieldError("Escribe un correo válido.");
      emailRef.current?.focus();
      return;
    }

    setFieldError(null);
    setFormError(null);
    setSubmitting(true);

    try {
      const response = await requestPasswordReset(trimmed.toLowerCase());
      setMessage(response || GENERIC_MESSAGE);
      setSent(true);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        const errors = getValidationErrors(cause);
        setFieldError(errors.email?.[0] ?? "Revisa el correo e inténtalo de nuevo.");
        emailRef.current?.focus();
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

  function resetForm(): void {
    setSent(false);
    setEmail("");
    setFieldError(null);
    setFormError(null);
    requestAnimationFrame(() => emailRef.current?.focus());
  }

  if (sent) {
    return (
      <div>
        <p className={styles.success} role="status">
          {message}
        </p>

        <button
          className={styles.submitAction}
          type="button"
          onClick={resetForm}
        >
          Probar con otro correo
        </button>

        <p className={styles.formActions}>
          <Link className={styles.authLink} href="/login">
            Volver a iniciar sesión
          </Link>
        </p>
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
            ref={emailRef}
            className={`${styles.input}${fieldError ? ` ${styles.inputError}` : ""}`}
            type="email"
            name="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Correo electrónico"
            aria-label="Correo electrónico"
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? "forgot-email-error" : undefined}
            autoComplete="email"
            inputMode="email"
            required
          />
        </div>

        {fieldError ? (
          <p className={styles.fieldError} id="forgot-email-error">
            {fieldError}
          </p>
        ) : null}
      </div>

      {formError ? (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      ) : null}

      <button className={styles.submitAction} type="submit" disabled={submitting}>
        {submitting ? "Enviando…" : "Enviar enlace"}
      </button>

      <p className={styles.formActions}>
        <Link className={styles.authLink} href="/login">
          Volver a iniciar sesión
        </Link>
      </p>
    </form>
  );
}
