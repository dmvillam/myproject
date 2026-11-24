/**
 * Configuración centralizada de URLs del frontend.
 *
 * `NEXT_PUBLIC_*` se incorpora en tiempo de build: si cambia el backend hay
 * que reconstruir el export estático.
 */

function readUrl(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}. Copia frontend/.env.example en frontend/.env.local.`,
    );
  }

  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`La variable ${name} no es una URL válida: ${value}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`La variable ${name} debe usar http o https: ${value}`);
  }

  return value.replace(/\/+$/, "");
}

const appUrl = readUrl("NEXT_PUBLIC_APP_URL", process.env.NEXT_PUBLIC_APP_URL);
const backendUrl = readUrl(
  "NEXT_PUBLIC_BACKEND_URL",
  process.env.NEXT_PUBLIC_BACKEND_URL,
);

export const env = {
  appUrl,
  backendUrl,
  apiUrl: `${backendUrl}/api/v1`,
  csrfUrl: `${backendUrl}/sanctum/csrf-cookie`,
} as const;
