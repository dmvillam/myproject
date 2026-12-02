"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { ApiError } from "@/lib/api";
import { getSafeNextPath, login } from "@/lib/auth";
import styles from "../auth.module.css";

type FieldErrors = {
  email?: string;
  password?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readServerFieldErrors(payload: unknown): FieldErrors {
  if (typeof payload !== "object" || payload === null || !("errors" in payload)) {
    return {};
  }

  const { errors } = payload;

  if (typeof errors !== "object" || errors === null) {
    return {};
  }

  const fieldErrors: FieldErrors = {};

  for (const field of ["email", "password"] as const) {
    const messages = (errors as Record<string, unknown>)[field];

    if (Array.isArray(messages) && typeof messages[0] === "string") {
      fieldErrors[field] = messages[0];
    }
  }

  return fieldErrors;
}

export function LoginForm() {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function validate(): FieldErrors {
    const nextErrors: FieldErrors = {};

    if (!email.trim()) {
      nextErrors.email = "Escribe tu correo.";
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = "Escribe un correo válido.";
    }

    if (!password) {
      nextErrors.password = "Escribe tu contraseña.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (inFlight.current) {
      return;
    }

    setFormError(null);

    const nextErrors = validate();

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      (nextErrors.email ? emailRef : passwordRef).current?.focus();

      return;
    }

    setFieldErrors({});
    inFlight.current = true;
    setSubmitting(true);

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
        remember,
      });

      const next = getSafeNextPath(
        new URLSearchParams(window.location.search).get("next"),
      );

      router.replace(next);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError("Correo o contraseña incorrectos.");
      } else if (error instanceof ApiError && error.status === 422) {
        const serverErrors = readServerFieldErrors(error.payload);
        setFieldErrors(serverErrors);
        setFormError("Revisa los campos marcados e inténtalo de nuevo.");

        if (serverErrors.email) {
          emailRef.current?.focus();
        } else if (serverErrors.password) {
          passwordRef.current?.focus();
        }
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(
          "Demasiados intentos. Espera un minuto e inténtalo de nuevo.",
        );
      } else {
        setFormError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
      }
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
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
            className={`${styles.input}${fieldErrors.email ? ` ${styles.inputError}` : ""}`}
            type="email"
            name="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Correo electrónico"
            aria-label="Correo electrónico"
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            autoComplete="email"
            inputMode="email"
            required
          />
        </div>
        {fieldErrors.email ? (
          <p className={styles.fieldError} id="login-email-error">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <div className={styles.control}>
          <Icon name="lock" size={15} className={styles.fieldIcon} />
          <input
            ref={passwordRef}
            className={`${styles.input} ${styles.inputWithAction}${fieldErrors.password ? ` ${styles.inputError}` : ""}`}
            type={showPassword ? "text" : "password"}
            name="password"
            id="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña"
            aria-label="Contraseña"
            aria-invalid={fieldErrors.password ? true : undefined}
            aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
            autoComplete="current-password"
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
        {fieldErrors.password ? (
          <p className={styles.fieldError} id="login-password-error">
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      <div className={styles.options}>
        <div className={styles.check}>
          <input
            className={styles.checkbox}
            type="checkbox"
            id="remember"
            name="remember"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          <label className={styles.checkLabel} htmlFor="remember">
            Mantener la sesión iniciada
          </label>
        </div>

        <Link className={styles.forgotLink} href="/forgot-password">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>

      {formError ? (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      ) : null}

      <button className={styles.submit} type="submit" disabled={submitting}>
        {submitting ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
