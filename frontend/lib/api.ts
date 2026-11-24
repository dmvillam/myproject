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
