import { env } from "@/config/env";

const JSON_HEADERS = "application/json";
const XSRF_COOKIE = "XSRF-TOKEN";
const XSRF_HEADER = "X-XSRF-TOKEN";

export class ApiError extends Error {
  readonly status: number;

  readonly payload: unknown;

  constructor(status: number, payload: unknown, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export function getCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${name}=`;
  const row = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(prefix));

  if (!row) {
    return null;
  }

  const value = row.slice(prefix.length);

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function ensureCsrfCookie(): Promise<void> {
  const response = await fetch(env.csrfUrl, {
    credentials: "include",
    headers: { Accept: JSON_HEADERS },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new ApiError(
      response.status,
      null,
      "No se pudo preparar la sesión.",
    );
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);

  headers.set("Accept", JSON_HEADERS);

  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", JSON_HEADERS);
  }

  const token = getCookie(XSRF_COOKIE);

  if (token) {
    headers.set(XSRF_HEADER, token);
  }

  const response = await fetch(`${env.apiUrl}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const text = await response.text();
  let payload: unknown = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : `La petición falló (${response.status}).`;

    throw new ApiError(response.status, payload, message);
  }

  return payload as T;
}

/**
 * Prepara el CSRF y reintenta una sola vez si Laravel responde 419.
 */
export async function apiWrite<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  await ensureCsrfCookie();

  try {
    return await apiFetch<T>(path, init);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 419) {
      throw error;
    }

    await ensureCsrfCookie();

    return apiFetch<T>(path, init);
  }
}

/**
 * Extrae los errores de validación de Laravel sin usar `any`.
 */
export function getValidationErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError)) {
    return {};
  }

  const payload = error.payload;

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("errors" in payload)
  ) {
    return {};
  }

  const errors = (payload as { errors?: unknown }).errors;

  if (typeof errors !== "object" || errors === null) {
    return {};
  }

  const result: Record<string, string[]> = {};

  for (const [field, messages] of Object.entries(
    errors as Record<string, unknown>,
  )) {
    if (
      Array.isArray(messages) &&
      messages.every((message) => typeof message === "string")
    ) {
      result[field] = messages;
    }
  }

  return result;
}

/**
 * Devuelve el mensaje del backend o el texto de respaldo.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const payload = error.payload;

    if (
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload
    ) {
      const message = (payload as { message?: unknown }).message;

      if (typeof message === "string" && message.trim()) {
        return message;
      }
    }

    if (error.message.trim()) {
      return error.message;
    }
  }

  return fallback;
}
