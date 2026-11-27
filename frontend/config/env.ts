/**
 * Configuración centralizada del frontend.
 *
 * `NEXT_PUBLIC_*` se incorpora en tiempo de build: si cambia el backend o la
 * marca hay que reconstruir el export estático.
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

function readText(name: string, value: string | undefined): string {
  const trimmed = (value ?? "").trim();

  if (!trimmed) {
    throw new Error(
      `Falta la variable de entorno ${name}. Copia frontend/.env.example en frontend/.env.local.`,
    );
  }

  return trimmed;
}

function readLogoUrl(name: string, value: string | undefined): string | null {
  const trimmed = (value ?? "").trim();

  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//")) {
      throw new Error(
        `La variable ${name} no admite rutas protocol-relative: ${trimmed}`,
      );
    }

    return trimmed;
  }

  let parsed: URL;

  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      `La variable ${name} debe ser una URL http(s) o una ruta que empiece por /: ${trimmed}`,
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`La variable ${name} debe usar http o https: ${trimmed}`);
  }

  return trimmed;
}

const appUrl = readUrl("NEXT_PUBLIC_APP_URL", process.env.NEXT_PUBLIC_APP_URL);
const backendUrl = readUrl(
  "NEXT_PUBLIC_BACKEND_URL",
  process.env.NEXT_PUBLIC_BACKEND_URL,
);
const brandName = readText(
  "NEXT_PUBLIC_BRAND_NAME",
  process.env.NEXT_PUBLIC_BRAND_NAME,
);
const brandTagline = (process.env.NEXT_PUBLIC_BRAND_TAGLINE ?? "").trim();
const brandLogoUrl = readLogoUrl(
  "NEXT_PUBLIC_BRAND_LOGO_URL",
  process.env.NEXT_PUBLIC_BRAND_LOGO_URL,
);

export const env = {
  appUrl,
  backendUrl,
  apiUrl: `${backendUrl}/api/v1`,
  csrfUrl: `${backendUrl}/sanctum/csrf-cookie`,
  brand: {
    name: brandName,
    tagline: brandTagline,
    logoUrl: brandLogoUrl,
  },
} as const;
